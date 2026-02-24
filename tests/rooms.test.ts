import request from 'supertest';
import { buildApp } from '../src/app';
import { db } from '../src/db/pool';

const app = buildApp();

let token: string;
let userId: string;

afterAll(async () => { await db.end(); });

beforeAll(async () => {
  await db.query('DELETE FROM users WHERE email = $1', ['roomtest@test.gs']);
  const res = await request(app)
    .post('/api/auth/register')
    .send({ username: 'roomtester', email: 'roomtest@test.gs', password: 'password123' });
  token = res.body.token;
  const { rows } = await db.query<{ id: string }>('SELECT id FROM users WHERE email = $1', ['roomtest@test.gs']);
  userId = rows[0].id;
});

describe('GET /api/rooms', () => {
  it('requires auth', async () => {
    const res = await request(app).get('/api/rooms');
    expect(res.status).toBe(401);
  });

  it('returns array', async () => {
    const res = await request(app)
      .get('/api/rooms')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe('POST /api/rooms', () => {
  it('creates a room', async () => {
    const res = await request(app)
      .post('/api/rooms')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Test Room', maxPlayers: 4 });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Test Room');
    expect(res.body.status).toBe('waiting');
  });

  it('rejects name too short', async () => {
    const res = await request(app)
      .post('/api/rooms')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'x', maxPlayers: 4 });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/rooms/:id/join', () => {
  it('joins successfully', async () => {
    const createRes = await request(app)
      .post('/api/rooms')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Joinable Room', maxPlayers: 4 });
    const roomId = createRes.body.id;

    const joinRes = await request(app)
      .post(`/api/rooms/${roomId}/join`)
      .set('Authorization', `Bearer ${token}`);
    expect(joinRes.status).toBe(200);
  });

  it('returns 404 for nonexistent room', async () => {
    const res = await request(app)
      .post('/api/rooms/00000000-0000-0000-0000-000000000000/join')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });
});
