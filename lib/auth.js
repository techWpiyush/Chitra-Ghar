import { createHmac, timingSafeEqual, createHash } from 'node:crypto';
import { cookies } from 'next/headers';

export const COOKIE = 'cg_admin';
const password = () => process.env.ADMIN_PASSWORD || '';
export const token = () => createHmac('sha256', password()).update('chitra-ghar-admin').digest('hex');
const same = (a, b) =>
  timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export const checkPassword = (value) => password() !== '' && same(value, password());
export async function isAdmin() {
  const value = (await cookies()).get(COOKIE)?.value;
  return Boolean(password() && value && same(value, token()));
}
