import { Request, Response, NextFunction } from 'express'
import * as svc from './rooms.service'

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const rooms = await svc.listRooms(req.query.status as string | undefined)
    res.json(rooms)
  } catch (err) {
    next(err)
  }
}

export async function get(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await svc.getRoom(req.params.id))
  } catch (err) {
    next(err)
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const room = await svc.createRoom(req.body, req.user!.id)
    res.status(201).json(room)
  } catch (err) {
    next(err)
  }
}

export async function join(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await svc.joinRoom(req.params.id, req.user!.id))
  } catch (err) {
    next(err)
  }
}

export async function leave(req: Request, res: Response, next: NextFunction) {
  try {
    await svc.leaveRoom(req.params.id, req.user!.id)
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
