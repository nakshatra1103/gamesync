import { db } from '../../db/pool';
import type { RoomRow } from '../../types';

export async function createRoom(name: string, maxPlayers: number, createdBy: string) {
  const { rows } = await db.query<RoomRow>(
    `INSERT INTO game_rooms (name, max_players, created_by)
     VALUES ($1, $2, $3)
     RETURNING id, name, status, max_players, created_by, created_at,
               0::bigint AS player_count`,
    [name, maxPlayers, createdBy]
  );
  return rows[0];
}

export async function listOpen() {
  const { rows } = await db.query<RoomRow & { player_count: number }>(
    `SELECT r.id, r.name, r.status, r.max_players, r.created_by, r.created_at,
            COUNT(rp.user_id)::int AS player_count
     FROM game_rooms r
     LEFT JOIN room_players rp ON rp.room_id = r.id
     WHERE r.status = 'waiting'
     GROUP BY r.id
     ORDER BY r.created_at DESC
     LIMIT 50`
  );
  return rows;
}

export async function findById(roomId: string) {
  const { rows } = await db.query<RoomRow>(
    `SELECT r.id, r.name, r.status, r.max_players, r.created_by, r.created_at,
            COUNT(rp.user_id)::int AS player_count
     FROM game_rooms r
     LEFT JOIN room_players rp ON rp.room_id = r.id
     WHERE r.id = $1
     GROUP BY r.id`,
    [roomId]
  );
  return rows[0] ?? null;
}

export async function joinRoom(roomId: string, userId: string) {
  await db.query(
    `INSERT INTO room_players (room_id, user_id)
     VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [roomId, userId]
  );
}

export async function leaveRoom(roomId: string, userId: string) {
  await db.query(
    'DELETE FROM room_players WHERE room_id = $1 AND user_id = $2',
    [roomId, userId]
  );
}

export async function setReady(roomId: string, userId: string, ready: boolean) {
  await db.query(
    `UPDATE room_players SET is_ready = $3
     WHERE room_id = $1 AND user_id = $2`,
    [roomId, userId, ready]
  );
}

export async function getRoomPlayers(roomId: string) {
  const { rows } = await db.query<{ user_id: string; username: string; is_ready: boolean }>(
    `SELECT rp.user_id, u.username, rp.is_ready
     FROM room_players rp
     JOIN users u ON u.id = rp.user_id
     WHERE rp.room_id = $1`,
    [roomId]
  );
  return rows;
}

export async function markRoomActive(roomId: string) {
  await db.query(
    `UPDATE game_rooms SET status = 'active', started_at = NOW() WHERE id = $1`,
    [roomId]
  );
}
