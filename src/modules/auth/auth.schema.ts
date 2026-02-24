import { z } from 'zod';

export const registerSchema = z.object({
  username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_]+$/, 'letters, numbers, underscores only'),
  email:    z.string().email(),
  password: z.string().min(8).max(72),
});

export const loginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
});

export type RegisterDto = z.infer<typeof registerSchema>;
export type LoginDto    = z.infer<typeof loginSchema>;
