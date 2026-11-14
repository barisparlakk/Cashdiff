// Product URL normalization and hashing. Contract: docs/INTERFACES.md section 2.
// This is the reference implementation: web/ and extension/ must produce the same output.
import { createHash } from 'node:crypto';

export function normalizeUrl(input: string): string {
  const url = new URL(input.trim());
  url.protocol = 'https:';
  url.hostname = url.hostname.toLowerCase();
  url.hash = '';
  url.search = '';
  url.port = '';

  let path = url.pathname;

  if (url.hostname.endsWith('amazon.com.tr')) {
    const asin = path.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
    if (asin) path = `/dp/${asin[1].toUpperCase()}`;
  } else if (url.hostname.endsWith('trendyol.com')) {
    const m = path.match(/^(.*-p-\d+)/);
    if (m) path = m[1];
  }

  if (path.length > 1 && path.endsWith('/')) path = path.replace(/\/+$/, '');
  return `https://${url.hostname}${path}`;
}

/** sha256(utf8(normalizedUrl)) as 64 lowercase hex chars. */
export function productHash(normalizedUrl: string): string {
  return createHash('sha256').update(normalizedUrl, 'utf8').digest('hex');
}
