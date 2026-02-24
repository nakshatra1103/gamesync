import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import * as svc from './leaderboard.service';

const router = Router();

router.get('/', async (_req, res, next) => {
  try { res.json(await svc.getTopN(50)); }
  catch (err) { next(err); }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try { res.json(await svc.getRank(req.user!.id)); }
  catch (err) { next(err); }
});

export default router;
