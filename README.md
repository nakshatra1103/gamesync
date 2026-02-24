# GameSync

Real-time multiplayer session engine. Handles game rooms, live leaderboards, and post-match ELO processing — built to run at scale.

[![CI](https://github.com/omnakshatra/gamesync/actions/workflows/ci.yml/badge.svg)](https://github.com/omnakshatra/gamesync/actions)

## What it does

- WebSocket game rooms with live player state via Socket.io
- Redis pub/sub adapter so rooms work across multiple server instances
- ELO rating system — match results processed async via BullMQ workers
- Live leaderboard served from Redis Sorted Sets, backed by PostgreSQL
- JWT auth with Zod input validation on every endpoint
- Docker Compose for local dev; GitHub Actions CI with real DB + Redis

## Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 20 + TypeScript |
| HTTP | Express.js |
| Real-time | Socket.io + Redis adapter |
| Database | PostgreSQL 16 |
| Cache / Pub-Sub | Redis 7 (ioredis) |
| Job Queue | BullMQ |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Validation | Zod |
| Testing | Jest + Supertest |
| Containers | Docker + Docker Compose |
| CI | GitHub Actions |

## Getting started

```bash
# clone and install
git clone https://github.com/omnakshatra/gamesync
cd gamesync
npm install

# env
cp .env.example .env
# edit .env — set JWT_SECRET to something long

# start infra
docker-compose up postgres redis -d

# run migrations
npm run migrate

# dev server (hot reload)
npm run dev
```

Open `http://localhost:4000` for the live demo UI.

## Docker (full stack)

```bash
docker-compose up --build
```

## API

### Auth
```
POST /api/auth/register   { username, email, password }
POST /api/auth/login      { email, password }
```

### Rooms (requires Authorization: Bearer <token>)
```
GET  /api/rooms
POST /api/rooms            { name, maxPlayers }
POST /api/rooms/:id/join
POST /api/rooms/:id/leave
POST /api/rooms/:id/ready  { ready: true }
POST /api/rooms/:id/start
```

### Leaderboard
```
GET  /api/leaderboard
GET  /api/leaderboard/me   (requires auth)
```

## WebSocket events

Connect with `{ auth: { token } }` in handshake.

| Emit | Description |
|---|---|
| `room:join` (roomId) | Join a Socket.io room |
| `room:leave` (roomId) | Leave a room |
| `game:event` ({ roomId, type, payload, seq }) | Broadcast game event to room |
| `match:finish` ({ matchId, loserId }) | Queue match result for processing |

| Listen | Description |
|---|---|
| `room:player_joined` | New player joined your room |
| `room:player_left` | Player left |
| `game:event` | Incoming game event from a player |
| `match:processing` | Match queued for ELO update |

## Project structure

```
src/
  config/          env validation
  db/
    migrations/    SQL migration files
    pool.ts        pg connection pool
  redis/           ioredis clients (primary, pub, sub)
  middleware/      auth, validate, rateLimit, errorHandler
  modules/
    auth/          register + login
    rooms/         room CRUD + player management
    leaderboard/   Redis sorted set reads + PostgreSQL fallback
  realtime/        Socket.io server + Redis adapter
  workers/         BullMQ match worker + ELO calc
  utils/           logger, errors
  app.ts           Express factory
  server.ts        boot sequence + graceful shutdown
tests/             Jest + Supertest integration tests
public/            Demo UI
```

## Tests

```bash
npm test
npm test -- --coverage
```

Tests require a running PostgreSQL and Redis instance. Use Docker Compose:

```bash
docker-compose up postgres redis -d
npm run migrate
npm test
```

## ELO system

Uses the standard chess ELO formula with K=32. After each match:
1. WebSocket `match:finish` event fires
2. Job added to BullMQ queue (non-blocking)
3. Worker fetches current ratings from PostgreSQL
4. Calculates new ratings
5. Updates PostgreSQL + Redis leaderboard atomically
6. Retries up to 3× with exponential backoff on failure
"# gamesync" 
"# gamesync" 
"# gamesync" 
