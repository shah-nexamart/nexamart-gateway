import { Router, Request, Response } from 'express';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    service: 'nexamart-gateway',
    timestamp: new Date().toISOString(),
  });
});

export default router;