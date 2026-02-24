import { Worker, Job } from 'bullmq'
import { rdb, KEYS } from '../../cache/client'
import { query, withTx } from '../../db/pool'
import { calcElo, floorElo } from '../../utils/elo'
import type { PostMatchJob } from '../../types'

const handle = async (job: Job<PostMatchJob>) => {
  const { matchId, results } = job.data

  const ratings = results.map(r => r.eloBefore)
  const scores = results.map(r => r.score)
  const deltas = calcElo(ratings, scores)

  await withTx(async client => {
    await client.query(
      `UPDATE matches SET status = 'completed', ended_at = NOW() WHERE id = $1`,
      [matchId]
    )

    for (let i = 0; i < results.length; i++) {
      const r = results[i]
      const delta = deltas[i]
      const newElo = floorElo(r.eloBefore, delta)
      const won = scores[i] === Math.max(...scores) && delta > 0

      await client.query(
        `UPDATE match_scores
         SET score = $1, correct = $2, wrong = $3, elo_delta = $4
         WHERE match_id = $5 AND user_id = $6`,
        [r.score, r.correct, r.wrong, delta, matchId, r.userId]
      )

      await client.query(
        `UPDATE users SET elo = $1,
          wins = wins + $2, losses = losses + $3
         WHERE id = $4`,
        [newElo, won ? 1 : 0, won ? 0 : 1, r.userId]
      )
    }
  })

  const pipeline = rdb.pipeline()
  for (let i = 0; i < results.length; i++) {
    const newElo = floorElo(results[i].eloBefore, deltas[i])
    pipeline.zadd(KEYS.leaderboard(), newElo, results[i].userId)
  }
  await pipeline.exec()
}

export const postMatchWorker = new Worker<PostMatchJob>(
  'postmatch',
  handle,
  {
    connection: rdb,
    concurrency: 5,
  }
)

postMatchWorker.on('failed', (job, err) => {
  process.stderr.write(`post-match job ${job?.id} failed: ${err.message}\n`)
})
