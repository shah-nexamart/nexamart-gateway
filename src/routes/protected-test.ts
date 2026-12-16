import { Router, Response } from 'express';
import { authenticateJWT } from '../middleware/auth';
import { AuthRequest } from '../types/auth-request';

const router = Router();

router.get('/', authenticateJWT, (req, res: Response) => {
  const authReq = req as AuthRequest;
  res.status(200).json({
    message: 'You accessed a protected route!',
    user: authReq.user,
  });
});

export default router;
