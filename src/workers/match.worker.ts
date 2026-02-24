import { Worker, Queue } from 'bullmq';
import { redis } from '../redis/client';
import { db } from '../db/pool';
import { syncToRedis } from '../modules/leaderboard/leaderboard.service';
import { log } from '../utils/logger';

export interface MatchCompletedJob {
  matchId: string;
  winnerId: string;
  loserId: string;
}

const QUEUE_NAME = 'matchcompleted';

export const matchQueue = new Queue<MatchCompletedJob>(QUEUE_NAME, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

function calcElo(winnerElo: number, loserElo: number): [number, number] {
  const K = 32;
  const expectedWinner = 1 / (1 + Math.pow(10, (loserElo - winnerElo) / 400));
  const expectedLoser  = 1 - expectedWinner;
  return [
    Math.round(winnerElo + K * (1 - expectedWinner)),
    Math.round(loserElo  + K * (0 - expectedLoser)),
  ];
}

export function startMatchWorker() {
  const worker = new Worker<MatchCompletedJob>(
    QUEUE_NAME,
    async (job) => {
      const { matchId, winnerId, loserId } = job.data;

      const [wRating, lRating] = await Promise.all([
        db.query<{ elo: number }>('SELECT elo FROM player_ratings WHERE user_id = $1', [winnerId]),
        db.query<{ elo: number }>('SELECT elo FROM player_ratings WHERE user_id = $1', [loserId]),
      ]);

      const wElo = wRating.rows[0]?.elo ?? 1000;
      const lElo = lRating.rows[0]?.elo ?? 1000;
      const [newWElo, newLElo] = calcElo(wElo, lElo);

      await db.query(
        `UPDATE player_ratings
         SET elo = $2, wins = wins + 1, streak = GREATEST(streak, 0) + 1, updated_at = NOW()
         WHERE user_id = $1`,
        [winnerId, newWElo]
      );

      await db.query(
        `UPDATE player_ratings
         SET elo = $2, losses = losses + 1, streak = LEAST(streak, 0) - 1, updated_at = NOW()
         WHERE user_id = $1`,
        [loserId, newLElo]
      );

      await db.query(
        `UPDATE matches SET status = 'completed', ended_at = NOW(), winner_id = $2 WHERE id = $1`,
        [matchId, winnerId]
      );

      await Promise.all([syncToRedis(winnerId, newWElo), syncToRedis(loserId, newLElo)]);
      log.info({ matchId, winnerId, wElo, newWElo, newLElo }, 'match processed');
    },
    { connection: redis, concurrency: 5 }
  );

  worker.on('failed', (job, err) => {
    log.error({ jobId: job?.id, err }, 'match job failed');
  });

  return worker;
}
