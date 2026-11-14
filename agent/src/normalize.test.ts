// Test vectors for docs/INTERFACES.md section 2. Copy these into web/ and extension/ tests too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeUrl, productHash } from './normalize.js';

const cases: [string, string][] = [
  [
    'https://www.trendyol.com/apple/iphone-18-pro-max-512gb-burgundy-p-1198082362?merchantId=968&boutiqueId=61#reviews',
    'https://www.trendyol.com/apple/iphone-18-pro-max-512gb-burgundy-p-1198082362',
  ],
  [
    'https://www.trendyol.com/apple/iphone-18-pro-max-512gb-burgundy-p-1198082362/yorumlar',
    'https://www.trendyol.com/apple/iphone-18-pro-max-512gb-burgundy-p-1198082362',
  ],
  [
    'https://www.amazon.com.tr/Some-Product-Name/dp/b089qxtqnd/ref=sr_1_3?keywords=x',
    'https://www.amazon.com.tr/dp/B089QXTQND',
  ],
  ['http://WWW.VatanBilgisayar.com/fx-991es-bilimsel-hesap-makinesi.html', 'https://www.vatanbilgisayar.com/fx-991es-bilimsel-hesap-makinesi.html'],
  ['https://demo.cashdiff.com/products/kulaklik-x/', 'https://demo.cashdiff.com/products/kulaklik-x'],
  ['https://demo.cashdiff.com/', 'https://demo.cashdiff.com/'],
];

test('normalizeUrl', () => {
  for (const [input, expected] of cases) assert.equal(normalizeUrl(input), expected, input);
});

test('normalizeUrl is idempotent', () => {
  for (const [, expected] of cases) assert.equal(normalizeUrl(expected), expected);
});

// Expected values computed independently: printf '%s' "<url>" | shasum -a 256
test('productHash is sha256 hex of the normalized URL', () => {
  assert.equal(
    productHash('https://www.vatanbilgisayar.com/fx-991es-bilimsel-hesap-makinesi.html'),
    '487cbc915de87c880798324466b2bb23a18194ce2f6b2b0a57b6d8b93be0f30a',
  );
  assert.equal(
    productHash(normalizeUrl('https://www.trendyol.com/apple/iphone-18-pro-max-512gb-burgundy-p-1198082362?merchantId=968')),
    '8742e414491cf23a44f7b2df499efee96b7b4b7d42423a123563fad9e7265994',
  );
});
