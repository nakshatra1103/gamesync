import { Router, Request, Response, NextFunction } from 'express'
import { guard } from '../../middleware/guard'
import * as svc from './lb.service'

const router = Router()

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    res.json(await svc.getTop(page))
  } catch (err) {
    next(err)
  }
})

router.get('/me', guard, async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json(await svc.getUserRank(req.user!.id))
  } catch (err) {
    next(err)
  }
})

export default router
