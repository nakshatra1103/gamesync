import * as repo from './rooms.repo';
import { notFound, badRequest, forbidden } from '../../utils/errors';
import type { CreateRoomDto } from './rooms.schema';

export async function create(dto: CreateRoomDto, userId: string) {
  return repo.createRoom(dto.name, dto.maxPlayers, userId);
}

export async function list() {
  return repo.listOpen();
}

export async function join(roomId: string, userId: string) {
  const room = await repo.findById(roomId);
  if (!room) throw notFound('Room');
  if (room.status !== 'waiting') throw badRequest('Room is no longer open');
  if (room.player_count >= room.max_players) throw badRequest('Room is full');

  await repo.joinRoom(roomId, userId);
  return repo.getRoomPlayers(roomId);
}

export async function leave(roomId: string, userId: string) {
  const room = await repo.findById(roomId);
  if (!room) throw notFound('Room');
  await repo.leaveRoom(roomId, userId);
}

export async function setReady(roomId: string, userId: string, ready: boolean) {
  const room = await repo.findById(roomId);
  if (!room) throw notFound('Room');
  if (room.status !== 'waiting') throw badRequest('Game already started');
  await repo.setReady(roomId, userId, ready);
  return repo.getRoomPlayers(roomId);
}

export async function startRoom(roomId: string, requesterId: string) {
  const room = await repo.findById(roomId);
  if (!room) throw notFound('Room');
  if (room.created_by !== requesterId) throw forbidden('Only the room host can start the game');
  if (room.status !== 'waiting') throw badRequest('Room already started');

  const players = await repo.getRoomPlayers(roomId);
  if (players.length < 2) throw badRequest('Need at least 2 players to start');

  const allReady = players.every(p => p.is_ready || p.user_id === requesterId);
  if (!allReady) throw badRequest('Not all players are ready');

  await repo.markRoomActive(roomId);
  return room;
}
