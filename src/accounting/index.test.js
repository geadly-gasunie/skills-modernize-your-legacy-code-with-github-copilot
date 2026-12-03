'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const { formatCents, parseAmount, credit, debit, MAX_CENTS } = require('./index.js');

const APP = path.join(__dirname, 'index.js');

function runApp(input) {
  const result = spawnSync(process.execPath, [APP], { input, encoding: 'utf8' });
  return { code: result.status, out: result.stdout };
}

test('formatCents pads to COBOL PIC 9(6)V99 display', () => {
  assert.equal(formatCents(100000), '001000.00');
  assert.equal(formatCents(5), '000000.05');
  assert.equal(formatCents(MAX_CENTS), '999999.99');
});

test('parseAmount truncates extra decimals instead of rounding', () => {
  assert.equal(parseAmount('10.999'), 1099);
  assert.equal(parseAmount('.5'), 50);
  assert.equal(parseAmount('5.'), 500);
  assert.equal(parseAmount('0'), 0);
});

test('parseAmount rejects negative, non-numeric, and over-limit amounts', () => {
  assert.throws(() => parseAmount('-5'), /Negative amounts are not allowed/);
  assert.throws(() => parseAmount('abc'), /Invalid amount/);
  assert.throws(() => parseAmount('.'), /Invalid amount/);
  assert.throws(() => parseAmount('1000000'), /exceeds the maximum/);
});

test('credit rejects a balance above the maximum without changing it', () => {
  const before = credit(0);
  assert.throws(() => credit(MAX_CENTS), /exceed the maximum balance/);
  assert.equal(credit(0), before);
});

test('debit allows an exact-balance debit and rejects an overdraft', () => {
  const balance = credit(0);
  assert.throws(() => debit(balance + 1), /Insufficient funds/);
  assert.equal(debit(balance), 0);
  credit(100000); // restore the opening balance for later tests
});

test('menu: view, credit, debit, and exit produce COBOL-style output', () => {
  const { code, out } = runApp('1\n2\n250.50\n3\n100\n4\n');
  assert.equal(code, 0);
  assert.match(out, /Current balance: 001000\.00/);
  assert.match(out, /Amount credited\. New balance: 001250\.50/);
  assert.match(out, /Amount debited\. New balance: 001150\.50/);
  assert.match(out, /Exiting the program\. Goodbye!/);
});

test('menu: invalid choice shows the COBOL message and the menu continues', () => {
  const { out } = runApp('9\n4\n');
  assert.match(out, /Invalid choice, please select 1-4\./);
  assert.match(out, /Exiting the program\. Goodbye!/);
});
