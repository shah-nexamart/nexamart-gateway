import { hashPassword, signAccessToken } from 'nexamart-security';

async function run() {
  const hash = await hashPassword('test123');
  console.log('Imported hashPassword from nexamart-security ✓');
  console.log('Hash:', hash.substring(0, 20) + '...');

  const token = signAccessToken({ sub: 'test-user', email: 'test@test.com', role: 'buyer' });
  console.log('Imported signAccessToken from nexamart-security ✓');
  console.log('Token:', token.substring(0, 30) + '...');
}

run();
