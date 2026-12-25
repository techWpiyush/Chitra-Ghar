import { isAdmin } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(_request, { params }) {
  if (!(await isAdmin())) return new Response('Not allowed', { status: 401 });
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new Response('Not found', { status: 404 });
  const sql = await db();
  const [row] = await sql`select image from order_items where id = ${id}`;
  if (!row?.image) return new Response('Not found', { status: 404 });
  return new Response(row.image, {
    headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' },
  });
}
