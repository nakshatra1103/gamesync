import request from 'supertest'
import express from 'express'
import authRouter from '../../src/modules/auth/auth.router'
import { AppError } from '../../src/utils/errors'
import type { Request, Response, NextFunction } from 'express'

const app = express()
app.use(express.json())
app.use('/api/auth', authRouter)
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message })
  }
  res.status(500).json({ error: 'unexpected' })
})

const uniq = () => Math.random().toString(36).slice(2, 8)

describe('POST /api/auth/register', () => {
  it('creates a user and returns token', async () => {
    const u = uniq()
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: `user_${u}`, email: `${u}@test.com`, password: 'password123' })

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('token')
    expect(res.body.user).toMatchObject({ username: `user_${u}`, elo: 1000 })
  })

  it('rejects duplicate email', async () => {
    const u = uniq()
    const payload = { username: `user_${u}`, email: `${u}@test.com`, password: 'password123' }
    await request(app).post('/api/auth/register').send(payload)
    const res = await request(app).post('/api/auth/register').send(payload)
    expect(res.status).toBe(409)
  })

  it('rejects short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: `u_${uniq()}`, email: `${uniq()}@t.com`, password: 'short' })
    expect(res.status).toBe(400)
  })
})

describe('POST /api/auth/login', () => {
  it('returns token on valid credentials', async () => {
    const u = uniq()
    await request(app).post('/api/auth/register')
      .send({ username: `user_${u}`, email: `${u}@test.com`, password: 'password123' })

    const res = await request(app).post('/api/auth/login')
      .send({ email: `${u}@test.com`, password: 'password123' })

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('token')
  })

  it('rejects wrong password', async () => {
    const u = uniq()
    await request(app).post('/api/auth/register')
      .send({ username: `user_${u}`, email: `${u}@test.com`, password: 'password123' })

    const res = await request(app).post('/api/auth/login')
      .send({ email: `${u}@test.com`, password: 'wrongpassword' })

    expect(res.status).toBe(401)
  })
})
