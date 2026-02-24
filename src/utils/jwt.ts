import jwt from 'jsonwebtoken'
import { cfg } from '../config/env'
import { User } from '../types'

type TokenPayload = Pick<User, 'id' | 'username' | 'elo'>

export const signToken = (payload: TokenPayload) =>
  jwt.sign(payload, cfg.JWT_SECRET, { expiresIn: cfg.JWT_EXPIRES_IN })

export const verifyToken = (token: string): TokenPayload => {
  const decoded = jwt.verify(token, cfg.JWT_SECRET)
  if (typeof decoded === 'string') throw new Error('malformed token')
  return decoded as TokenPayload
}
