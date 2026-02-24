export interface JwtPayload {
  sub: string;
  username: string;
  iat?: number;
  exp?: number;
}

export interface AuthUser {
  id: string;
  username: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export type RoomStatus = 'waiting' | 'active' | 'finished';
export type MatchStatus = 'in_progress' | 'completed' | 'abandoned';

export interface UserRow {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  created_at: Date;
}

export interface RoomRow {
  id: string;
  name: string;
  status: RoomStatus;
  max_players: number;
  created_by: string;
  player_count: number;
  created_at: Date;
}

export interface MatchRow {
  id: string;
  room_id: string;
  status: MatchStatus;
  started_at: Date;
  ended_at: Date | null;
  winner_id: string | null;
}

export interface RatingRow {
  user_id: string;
  elo: number;
  wins: number;
  losses: number;
  streak: number;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  elo: number;
  wins: number;
  losses: number;
}
