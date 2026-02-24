import request from 'supertest';
import { buildApp } from '../src/app';
import { db } from '../src/db/pool';

const app = buildApp();

afterAll(async () => { await db.end(); });

beforeEach(async () => {
  await db.query('DELETE FROM users WHERE email LIKE $1', ['%@test.gs']);
});

describe('POST /api/auth/register', () => {
  it('creates account and returns token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'tester1', email: 'tester1@test.gs', password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.username).toBe('tester1');
  });

  it('rejects duplicate email', async () => {
    const payload = { username: 'dup1', email: 'dup@test.gs', password: 'password123' };
    await request(app).post('/api/auth/register').send(payload);
    const res = await request(app).post('/api/auth/register').send({ ...payload, username: 'dup2' });
    expect(res.status).toBe(409);
  });

  it('rejects weak password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'weakpw', email: 'weak@test.gs', password: '123' });
    expect(res.status).toBe(400);
  });

  it('rejects bad username characters', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'bad name!', email: 'bad@test.gs', password: 'password123' });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ username: 'loginuser', email: 'login@test.gs', password: 'password123' });
  });

  it('returns token on valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@test.gs', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('rejects wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@test.gs', password: 'wrongpassword' });
    expect(res.status).toBe(401);
  });

  it('rejects nonexistent user', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ghost@test.gs', password: 'password123' });
    expect(res.status).toBe(401);
  });
});
