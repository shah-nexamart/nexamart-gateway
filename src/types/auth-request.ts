import { Request } from 'express';
import { JwtPayload } from 'nexamart-security';

export interface AuthRequest extends Request {
  user?: JwtPayload;
}
