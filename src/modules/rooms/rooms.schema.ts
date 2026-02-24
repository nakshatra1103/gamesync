import { z } from 'zod';

export const createRoomSchema = z.object({
  name:       z.string().min(2).max(64),
  maxPlayers: z.number().int().min(2).max(16).default(4),
});

export type CreateRoomDto = z.infer<typeof createRoomSchema>;
