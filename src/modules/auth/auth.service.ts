import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../../db/pool';
import { cfg } from '../../config';
import { conflict, unauthorized } from '../../utils/errors';
import type { RegisterDto, LoginDto } from './auth.schema';
import type { UserRow } from '../../types';

async function findByEmail(email: string): Promise<UserRow | null> {
  const { rows } = await db.query<UserRow>(
    'SELECT * FROM users WHERE email = $1 LIMIT 1',
    [email]
  );
  return rows[0] ?? null;
}

function signToken(userId: string, username: string) {
  return jwt.sign(
    { sub: userId, username },
    cfg.JWT_SECRET,
    { expiresIn: cfg.JWT_EXPIRES_IN }
  );
}

export async function register(dto: RegisterDto) {
  const existing = await findByEmail(dto.email);
  if (existing) throw conflict('Email already registered');

  const { rows } = await db.query<{ id: string; username: string }>(
    `INSERT INTO users (username, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, username`,
    [dto.username, dto.email, await bcrypt.hash(dto.password, cfg.BCRYPT_ROUNDS)]
  );

  await db.query(
    'INSERT INTO player_ratings (user_id) VALUES ($1) ON CONFLICT DO NOTHING',
    [rows[0].id]
  );

  return { token: signToken(rows[0].id, rows[0].username), username: rows[0].username };
}

export async function login(dto: LoginDto) {
  const user = await findByEmail(dto.email);
  if (!user) throw unauthorized();

  const ok = await bcrypt.compare(dto.password, user.password_hash);
  if (!ok) throw unauthorized();

  return { token: signToken(user.id, user.username), username: user.username };
}
