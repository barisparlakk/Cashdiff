import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanLang } from './i18n-copy';

test('only tr and en are accepted', () => {
  assert.equal(cleanLang('tr'), 'tr');
  assert.equal(cleanLang('en'), 'en');
  for (const v of ['EN', 'de', '', ' tr', null, undefined]) assert.equal(cleanLang(v), null);
});
