'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { COOKIE, checkPassword, isAdmin, token } from '@/lib/auth';
import { db } from '@/lib/db';

export async function login(formData) {
  if (!checkPassword(String(formData.get('password') ?? ''))) {
    await new Promise((r) => setTimeout(r, 1500));
    redirect('/admin?wrong=1');
  }
  (await cookies()).set(COOKIE, token(), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 7,
  });
  redirect('/admin');
}

export async function logout() {
  (await cookies()).delete(COOKIE);
  redirect('/admin');
}

export async function updateOrder(formData) {
  if (!(await isAdmin())) redirect('/admin');
  const id = Number(formData.get('id'));
  const action = formData.get('action');
  if (!Number.isInteger(id)) return;
  const sql = await db();
  if (action === 'paid') await sql`update orders set paid = not paid where id = ${id}`;
  else if (['new', 'delivered', 'cancelled'].includes(action)) await sql`update orders set status = ${action} where id = ${id}`;
  revalidatePath('/admin');
}
