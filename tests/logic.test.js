// Run with: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const J = require('../js/logic.js');

const now = new Date('2026-12-27T13:00:00');
const make = o => Object.assign({
  id: 'a', bookingDate: '2026-12-20', eventDate: '2026-12-27', eventTime: '18:00', duration: 2, eventType: 'Birthday', place: 'Adajan, Surat',
  costumes: ['panda'], name: 'Test Customer', mobile: '9876543210', otherMobile: '', total: 5000, helper: false, helperCharge: 0,
  advance: 2000, advanceMethod: 'UPI', remainingMethod: '', cancelled: false, addedBy: 'Admin'
}, o);
const ids = (list, f) => J.select(list, f, now).map(b => b.id);

test('remaining is total minus advance, and never includes the helper charge', () => {
  assert.equal(J.remaining(make()), 3000);
  assert.equal(J.remaining(make({ helper: true, helperCharge: 500 })), 3000);
});
test('nothing is due once received or cancelled', () => {
  assert.equal(J.due(make({ remainingMethod: 'Cash' })), 0);
  assert.equal(J.due(make({ cancelled: true })), 0);
});
test('status follows the clock and payment', () => {
  assert.equal(J.status(make(), now), 'upcoming');
  assert.equal(J.status(make({ eventTime: '12:00' }), now), 'live');
  assert.equal(J.status(make({ eventTime: '09:00' }), now), 'event-done');
  assert.equal(J.status(make({ eventTime: '09:00', remainingMethod: 'UPI' }), now), 'order-done');
  assert.equal(J.status(make({ eventTime: '09:00', cancelled: true }), now), 'cancelled');
});
test('each filter shows the right bookings', () => {
  const list = [make({ id: 'evening' }), make({ id: 'morning', eventTime: '09:00', remainingMethod: 'Cash' }), make({ id: 'tomorrow', eventDate: '2026-12-28' }),
    make({ id: 'old', eventDate: '2026-12-01' }), make({ id: 'off', cancelled: true }), make({ id: 'overnight', eventDate: '2026-12-26', eventTime: '22:00', duration: 16 })];
  assert.deepEqual(ids(list, 'today'), ['overnight', 'morning', 'evening']);
  assert.deepEqual(ids(list, 'upcoming'), ['evening', 'tomorrow']);
  assert.deepEqual(ids(list, 'due'), ['old', 'overnight', 'evening', 'tomorrow']);
  assert.deepEqual(ids(list, 'event-done'), ['morning', 'old']);
  assert.deepEqual(ids(list, 'order-done'), ['morning']);
  assert.deepEqual(ids(list, 'cancelled'), ['off']);
  assert.equal(ids(list, 'all').length, 6);
});
test('search matches customer, phone and cartoon', () => {
  assert.equal(J.select([make()], 'all', now, 'test panda').length, 1);
  assert.equal(J.select([make()], 'all', now, 'gorilla').length, 0);
});
test('date range works on event date or booking date, including both ends', () => {
  const list = [make({ id: 'a' }), make({ id: 'b', eventDate: '2026-12-30' }), make({ id: 'c', eventDate: '2027-01-05', bookingDate: '2026-12-26' })];
  const get = r => J.select(list, 'all', now, '', r).map(b => b.id).sort().join('');
  assert.equal(get({ by: 'eventDate', from: '2026-12-27', to: '2026-12-30' }), 'ab');
  assert.equal(get({ by: 'eventDate', from: '2026-12-28', to: '' }), 'bc');
  assert.equal(get({ by: 'bookingDate', from: '', to: '2026-12-20' }), 'ab');
});
test('WhatsApp message goes to the customer and leaves out the helper charge', () => {
  const b = make({ helper: true, helperCharge: 777, place: 'A & B, #5' });
  const url = new URL(J.whatsappLink(b)), text = url.searchParams.get('text');
  assert.equal(url.pathname, '/919876543210');
  assert.ok(text.includes('Remaining amount: ₹3,000') && text.includes('Place: A & B, #5') && !text.includes('777'));
  assert.ok(J.whatsappText(make({ remainingMethod: 'Cash' })).includes('Remaining paid: ₹3,000 (Cash)'));
});
test('mobile numbers are cleaned', () => {
  for (const v of ['+91 98765-43210', '098765 43210', '9876543210']) assert.equal(J.cleanMobile(v), '9876543210');
});
test('validation', () => {
  assert.deepEqual(J.validate(make()), {});
  assert.ok(J.validate(make({ advance: 6000 })).advance);
  assert.ok(J.validate(make({ advanceMethod: '' })).advanceMethod);
  for (const m of ['', '12345', '98765432101', '1234567890']) assert.ok(J.validate(make({ mobile: m })).mobile);
  assert.ok(J.validate(make({ eventDate: '2026-02-31' })).eventDate);
  assert.ok(J.validate(make({ costumes: [] })).costumes);
  assert.deepEqual(J.validate(make({ advance: 0, advanceMethod: '' })), {});
});
test('backup restores good bookings and rejects bad ones', () => {
  assert.deepEqual(J.fromBackup(JSON.parse(JSON.stringify(make()))), make());
  assert.equal(J.fromBackup({ id: 'x' }), null);
  assert.equal(J.fromBackup(null), null);
});
test('CSV escapes commas and formulas', () => {
  const csv = J.toCSV([make({ name: '=1+1', place: 'A, "B"' })], now);
  assert.ok(csv.includes("'=1+1") && csv.includes('"A, ""B"""'));
});
