import { Request, Response, NextFunction } from 'express'
import * as svc from './auth.service'
import { notFound } from '../../utils/errors'

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await svc.register(req.body)
    res.status(201).json(result)
  } catch (err) {
    next(err)
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await svc.login(req.body)
    res.json(result)
  } catch (err) {
    next(err)
  }
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    const profile = await svc.getProfile(req.user!.id)
    if (!profile) return next(notFound('user'))
    res.json(profile)
  } catch (err) {
    next(err)
  }
}
