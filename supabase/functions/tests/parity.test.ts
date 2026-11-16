// The Edge Functions' copy of normalize.ts must stay identical to agent/src/normalize.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as agent from '../../../agent/src/normalize.ts';
import * as shared from '../_shared/normalize.ts';

const code = (path: string) => {
  const src = readFileSync(new URL(path, import.meta.url), 'utf8');
  return src.slice(src.indexOf('import ')); // ignore the header comment
};

test('shared normalize.ts is a byte-identical copy of the agent’s (after the header)', () => {
  assert.equal(code('../_shared/normalize.ts'), code('../../../agent/src/normalize.ts'));
});

test('both give the same normalized URL and hash', () => {
  const urls = [
    'https://cashdiff-demo-store.vercel.app/products/aurora-anc-kablosuz-kulaklik?aff=cashdiff',
    'http://localhost:3001/products/r5-robot-supurge/',
    'https://www.vatanbilgisayar.com/iphone-15-akilli-telefon.html#x',
    'https://www.amazon.com.tr/Foo/dp/b089qxtqnd/ref=1',
  ];
  for (const u of urls) {
    assert.equal(shared.normalizeUrl(u), agent.normalizeUrl(u));
    assert.equal(shared.productHash(shared.normalizeUrl(u)), agent.productHash(agent.normalizeUrl(u)));
  }
});
