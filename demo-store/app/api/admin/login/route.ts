import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, loginToken } from '@/lib/auth';

// A wrong password waits a second before the answer, so guessing the shared password is slow.
const WRONG_PASSWORD_DELAY_MS = 1000;

export async function POST(req: Request) {
  const form = await req.formData();
  const token = loginToken(String(form.get('password') ?? ''));
  if (!token) await new Promise((r) => setTimeout(r, WRONG_PASSWORD_DELAY_MS));
  const res = NextResponse.redirect(new URL(token ? '/admin' : '/admin?error=1', req.url), 303);
  if (token) {
    res.cookies.set(ADMIN_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: new URL(req.url).protocol === 'https:',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
  }
  return res;
}
