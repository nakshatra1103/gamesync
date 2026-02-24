import { rdb, KEYS } from '../../cache/client'
import { query } from '../../db/pool'
import type { LeaderboardEntry } from '../../types'

const PAGE = 50

export async function getTop(page = 1): Promise<LeaderboardEntry[]> {
  const start = (page - 1) * PAGE
  const end = start + PAGE - 1

  const ids = await rdb.zrevrange(KEYS.leaderboard(), start, end)
  if (!ids.length) return []

  const placeholders = ids.map((_, i) => `$${i + 1}`).join(',')
  const { rows } = await query<Omit<LeaderboardEntry, 'rank'>>(
    `SELECT id AS "userId", username, elo, wins, losses
     FROM users WHERE id = ANY(ARRAY[${placeholders}]::uuid[])`,
    ids
  )

  const rankMap = new Map(ids.map((id, i) => [id, start + i + 1]))

  return rows
    .map(r => ({ ...r, rank: rankMap.get(r.userId) ?? 0 }))
    .sort((a, b) => a.rank - b.rank)
}

export async function getUserRank(userId: string) {
  const rank = await rdb.zrevrank(KEYS.leaderboard(), userId)
  const score = await rdb.zscore(KEYS.leaderboard(), userId)
  return {
    rank: rank !== null ? rank + 1 : null,
    elo: score !== null ? Number(score) : null,
  }
}

export async function syncFromDb() {
  const { rows } = await query<{ id: string; elo: number }>(
    'SELECT id, elo FROM users'
  )

  const pipeline = rdb.pipeline()
  for (const r of rows) {
    pipeline.zadd(KEYS.leaderboard(), r.elo, r.id)
  }
  await pipeline.exec()
}
