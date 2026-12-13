import { NextResponse, type NextRequest } from 'next/server';
import { cleanLang, LANG_COOKIE } from './lib/i18n-copy';

// Affiliate attribution: arriving through a CashDiff link (?aff=cashdiff) sets a 30-day cookie, so
// the sale still counts if the buyer browses around before checking out. Same rule as cleanAffiliate.
// The same links carry ?lang=tr|en: it is saved in the `lang` cookie (the choice getLang reads) and
// dropped from the URL with a redirect, so the TR/EN switch keeps working afterwards.
export function proxy(req: NextRequest) {
  const url = req.nextUrl.clone();
  const lang = cleanLang(url.searchParams.get('lang'));
  if (url.searchParams.has('lang')) url.searchParams.delete('lang');
  const res = lang ? NextResponse.redirect(url) : NextResponse.next();
  if (lang) res.cookies.set(LANG_COOKIE, lang, { maxAge: 365 * 24 * 3600, path: '/', sameSite: 'lax' });
  const aff = req.nextUrl.searchParams.get('aff');
  if (aff && /^[a-z0-9_-]{1,32}$/.test(aff)) {
    res.cookies.set('aff', aff, { maxAge: 30 * 24 * 3600, path: '/', sameSite: 'lax', httpOnly: true });
  }
  return res;
}

export const config = { matcher: ['/((?!api|_next|favicon|.*\\..*).*)'] };
