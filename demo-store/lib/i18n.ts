// Server side of the language switch (same rule as web/app/i18n.ts).
import 'server-only';
import { cookies, headers } from 'next/headers';
import { LANG_COOKIE, type Lang } from './i18n-copy';

/** The visitor's choice from the cookie, else their browser's first preference, else Turkish. */
export async function getLang(): Promise<Lang> {
  const saved = (await cookies()).get(LANG_COOKIE)?.value;
  if (saved === 'tr' || saved === 'en') return saved;
  const accept = (await headers()).get('accept-language') ?? '';
  return /^\s*en\b/i.test(accept) ? 'en' : 'tr';
}
