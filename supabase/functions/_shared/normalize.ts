// COPY of agent/src/normalize.ts (the reference implementation, docs/INTERFACES.md §2).
// Edge Functions can only bundle files under supabase/functions/, so this is a copy.
// supabase/functions/tests/parity.test.ts fails if the two ever differ: edit both together.
import { createHash } from 'node:crypto';

export function normalizeUrl(input: string): string {
  const url = new URL(input.trim());
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (!local) {
    // Local demo store keeps http and its port; real stores are always https on the default port.
    url.protocol = 'https:';
    url.port = '';
  }
  url.hostname = url.hostname.toLowerCase();
  url.hash = '';
  url.search = '';

  let path = url.pathname;

  if (url.hostname.endsWith('amazon.com.tr')) {
    const asin = path.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
    if (asin) path = `/dp/${asin[1].toUpperCase()}`;
  } else if (url.hostname.endsWith('trendyol.com')) {
    const m = path.match(/^(.*-p-\d+)/);
    if (m) path = m[1];
  }

  if (path.length > 1 && path.endsWith('/')) path = path.replace(/\/+$/, '');
  return `${url.protocol}//${url.host}${path}`;
}

/** sha256(utf8(normalizedUrl)) as 64 lowercase hex chars. */
export function productHash(normalizedUrl: string): string {
  return createHash('sha256').update(normalizedUrl, 'utf8').digest('hex');
}
