import { db } from '../../db/pool';
import { redis, KEYS } from '../../redis/client';
import type { LeaderboardEntry } from '../../types';

const CURRENT_SEASON = 'season:1';

export async function getTopN(n = 50): Promise<LeaderboardEntry[]> {
  const key = KEYS.leaderboard(CURRENT_SEASON);
  const raw = await redis.zrevrange(key, 0, n - 1, 'WITHSCORES');

  if (raw.length > 0) {
    const entries: LeaderboardEntry[] = [];
    for (let i = 0; i < raw.length; i += 2) {
      const userId = raw[i];
      const elo    = parseInt(raw[i + 1], 10);
      const { rows } = await db.query<{ username: string; wins: number; losses: number }>(
        `SELECT u.username, pr.wins, pr.losses
         FROM users u JOIN player_ratings pr ON pr.user_id = u.id
         WHERE u.id = $1`,
        [userId]
      );
      if (rows[0]) {
        entries.push({ rank: entries.length + 1, username: rows[0].username, elo, wins: rows[0].wins, losses: rows[0].losses });
      }
    }
    return entries;
  }

  const { rows } = await db.query<{ user_id: string; username: string; elo: number; wins: number; losses: number }>(
    `SELECT pr.user_id, u.username, pr.elo, pr.wins, pr.losses
     FROM player_ratings pr
     JOIN users u ON u.id = pr.user_id
     ORDER BY pr.elo DESC
     LIMIT $1`,
    [n]
  );

  return rows.map((r, idx) => ({
    rank: idx + 1,
    username: r.username,
    elo: r.elo,
    wins: r.wins,
    losses: r.losses,
  }));
}

export async function getRank(userId: string) {
  const key = KEYS.leaderboard(CURRENT_SEASON);
  const rank = await redis.zrevrank(key, userId);
  const score = await redis.zscore(key, userId);
  return {
    rank: rank !== null ? rank + 1 : null,
    elo: score ? parseInt(score, 10) : null,
  };
}

export async function syncToRedis(userId: string, elo: number) {
  await redis.zadd(KEYS.leaderboard(CURRENT_SEASON), elo, userId);
}
