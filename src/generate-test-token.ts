import 'dotenv/config';
import { signAccessToken } from 'nexamart-security';

const token = signAccessToken({
  sub: 'test-user-123',
  email: 'damian@nexamart.com',
  role: 'vendor',
});

console.log(token);