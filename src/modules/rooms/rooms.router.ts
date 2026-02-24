import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { createRoomSchema } from './rooms.schema';
import * as svc from './rooms.service';

const router = Router();

router.use(requireAuth);

router.get('/', async (_req, res, next) => {
  try { res.json(await svc.list()); }
  catch (err) { next(err); }
});

router.post('/', validate(createRoomSchema), async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await svc.create(req.body, req.user!.id)); }
  catch (err) { next(err); }
});

router.post('/:id/join', async (req, res, next) => {
  try { res.json(await svc.join(req.params.id, req.user!.id)); }
  catch (err) { next(err); }
});

router.post('/:id/leave', async (req, res, next) => {
  try { await svc.leave(req.params.id, req.user!.id); res.sendStatus(204); }
  catch (err) { next(err); }
});

router.post('/:id/ready', async (req, res, next) => {
  try {
    const ready = req.body?.ready !== false;
    res.json(await svc.setReady(req.params.id, req.user!.id, ready));
  } catch (err) { next(err); }
});

router.post('/:id/start', async (req, res, next) => {
  try { res.json(await svc.startRoom(req.params.id, req.user!.id)); }
  catch (err) { next(err); }
});

export default router;
