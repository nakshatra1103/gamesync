import { Router, Request, Response, NextFunction } from 'express';
import { validate } from '../../middleware/validate';
import { rateLimit } from '../../middleware/rateLimit';
import { registerSchema, loginSchema } from './auth.schema';
import * as svc from './auth.service';

const router = Router();
const loginLimit = rateLimit({ windowSecs: 60, max: 10 });

router.post(
  '/register',
  validate(registerSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await svc.register(req.body);
      res.status(201).json(result);
    } catch (err) { next(err); }
  }
);

router.post(
  '/login',
  loginLimit,
  validate(loginSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await svc.login(req.body);
      res.json(result);
    } catch (err) { next(err); }
  }
);

export default router;
