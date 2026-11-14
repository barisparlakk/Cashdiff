import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toKurus } from './price.js';

test('toKurus', () => {
  const cases: [unknown, number | null][] = [
    ['159999.00', 15999900],
    ['1799', 179900],
    [1299, 129900],
    [1544.79, 154479],
    [0.1 + 0.2, 30],
    ['1.299,00', 129900],
    ['1,299.50', 129950],
    ['2.399', 239900],
    ['389,00 TL', 38900],
    ['389,5', 38950],
    ['12.345.678', 1234567800],
    ['', null],
    ['abc', null],
    [0, null],
    [-5, null],
    [null, null],
    [undefined, null],
    ['1.2345', null],
  ];
  for (const [input, expected] of cases) assert.equal(toKurus(input), expected, String(input));
});
