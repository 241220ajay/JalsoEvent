const test = require('node:test');
const assert = require('node:assert/strict');
const { assemble } = require('../js/pdf.js');

test('the PDF index points at every object', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
  const pdf = Buffer.from(assemble([{ width: 10, height: 7, jpeg }, { width: 10, height: 7, jpeg }], 'જલસો')).toString('latin1');
  const start = Number(/startxref\n(\d+)\n%%EOF/.exec(pdf)[1]);
  assert.equal(pdf.slice(start, start + 4), 'xref');
  const offsets = [...pdf.slice(start).matchAll(/(\d{10}) 00000 n/g)].map(m => Number(m[1]));
  assert.equal(offsets.length, 9);
  offsets.forEach((o, i) => assert.ok(pdf.slice(o).startsWith(i + 1 + ' 0 obj')));
  assert.ok(pdf.includes('/Count 2'));
});
