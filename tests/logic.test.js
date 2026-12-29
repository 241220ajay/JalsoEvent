// Run with: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const J = require('../js/logic.js');

const now = new Date('2026-12-27T13:00:00');
const make = o => Object.assign({
  id: 'a', bookingDate: '2026-12-20', eventDate: '2026-12-27', eventTime: '18:00', duration: 2, eventType: 'Birthday', place: '',
  building: 'A-101 Sample Heights', area: 'Adajan', nearby: 'City Garden', city: 'Surat', state: 'Gujarat', pincode: '395009',
  costumes: ['panda'], name: 'Test Customer', mobile: '9876543210', otherMobile: '', total: 5000, helper: false, helperCharge: 0,
  advance: 2000, advanceMethod: 'UPI', remainingMethod: '', cancelled: false,
  completed: false, refundAmount: 0, refundMethod: '', files: [], addedBy: 'Admin'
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
test('status follows the clock, but only a person can complete an order', () => {
  assert.equal(J.status(make(), now), 'upcoming');
  assert.equal(J.status(make({ eventTime: '12:00' }), now), 'live');
  assert.equal(J.status(make({ eventTime: '09:00' }), now), 'over');
  assert.equal(J.status(make({ eventTime: '09:00', remainingMethod: 'UPI' }), now), 'over');
  assert.equal(J.status(make({ eventTime: '09:00', completed: true, remainingMethod: 'UPI' }), now), 'done');
  assert.equal(J.status(make({ eventDate: '2020-01-01', remainingMethod: 'UPI' }), now), 'over');
  assert.equal(J.status(make({ eventTime: '09:00', cancelled: true }), now), 'cancelled');
});
test('each filter shows the right bookings', () => {
  const list = [make({ id: 'evening' }), make({ id: 'morning', eventTime: '09:00', completed: true, remainingMethod: 'Cash' }), make({ id: 'tomorrow', eventDate: '2026-12-28' }),
    make({ id: 'old', eventDate: '2026-12-01' }), make({ id: 'off', cancelled: true }), make({ id: 'overnight', eventDate: '2026-12-26', eventTime: '22:00', duration: 16 })];
  assert.deepEqual(ids(list, 'today'), ['overnight', 'morning', 'evening']);
  assert.deepEqual(ids(list, 'upcoming'), ['evening', 'tomorrow']);
  assert.deepEqual(ids(list, 'due'), ['old', 'overnight', 'evening', 'tomorrow']);
  assert.deepEqual(ids(list, 'over'), ['old']);
  assert.deepEqual(ids(list, 'done'), ['morning']);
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
  const b = make({ helper: true, helperCharge: 777, building: 'A & B, #5' });
  const url = new URL(J.whatsappLink(b)), text = url.searchParams.get('text');
  assert.equal(url.pathname, '/919876543210');
  assert.ok(text.includes('Remaining amount: ₹3,000') && text.includes('Place: A & B, #5, Adajan, near City Garden, Surat, Gujarat 395009') && !text.includes('777'));
  assert.ok(J.whatsappText(make({ remainingMethod: 'Cash' })).includes('Remaining paid: ₹3,000 (Cash)'));
});
test('mobile numbers are cleaned', () => {
  for (const v of ['+91 98765-43210', '098765 43210', '9876543210']) assert.equal(J.cleanMobile(v), '9876543210');
});
test('a time after midnight belongs to the night of the event date', () => {
  const b = make({ eventTime: '01:00' });
  assert.equal(J.dateKey(J.startOf(b)), '2026-12-28');
  assert.equal(J.status(b, now), 'upcoming');
  assert.equal(J.select([b], 'today', now).length, 1);
  assert.equal(J.select([b], 'today', new Date('2026-12-28T00:30:00')).length, 1);
  assert.match(J.whatsappText(b), /Date: Sunday,? 27 December 2026\n⏰ Time: 1:00 am \(Night, after midnight, 28 December\)/);
});
test('contact details are cleaned, checked and sent', () => {
  const raw = { name: ' Hardik Vora ', phones: '+91 83471 31966, 9876543210', email: '', menu: '', instagram: 'https://www.instagram.com/jalsoevent?fqnt=abc%3D%3D' };
  const { value, error } = J.checkContact(raw);
  assert.equal(error, '');
  assert.deepEqual(value, { name: 'Hardik Vora', phones: '8347131966, 9876543210', email: '', menu: '', instagram: 'jalsoevent' });
  assert.ok(J.checkContact({ ...raw, phones: '12345' }).error && J.checkContact({ ...raw, email: 'x' }).error && J.checkContact({ ...raw, instagram: 'a b' }).error);
  const text = J.contactText(value);
  assert.ok(text.includes('Contact: Hardik Vora, 83471 31966, 98765 43210') && text.includes('Gorilla, Panda') && !text.includes('Email'));
  assert.ok(J.contactText({ ...value, menu: 'Panda ₹1' }).includes('*Menu*\nPanda ₹1'));
  assert.ok(J.whatsappText(make()).includes('Instagram: https://www.instagram.com/jalsoevent'));
  assert.ok(J.sendLink('', 'hi').startsWith('https://wa.me/?text='));
});
test('the message names the part of the day', () => {
  for (const [t, name] of [['05:00', 'Morning'], ['11:45', 'Morning'], ['12:00', 'Evening'], ['17:45', 'Evening'], ['18:00', 'Night'], ['02:00', 'Night']]) assert.equal(J.periodOf(make({ eventTime: t })), name);
  assert.ok(J.whatsappText(make({ eventTime: '19:00' })).includes('Time: 7:00 pm (Night)'));
});
test('cartoons can be added, renamed and hidden', () => {
  const photo = 'data:image/jpeg;base64,AAAA';
  J.setCartoons([{ id: 'n1', name: 'Yellow duck', photo, active: true, added: 1 }, { id: 'panda', name: 'Big panda', photo: '', active: true }, { id: 'gorilla', name: 'Gorilla', photo: 'javascript:x', active: false }]);
  assert.equal(J.costumeNames(make({ costumes: ['panda', 'n1', 'gorilla'] })), 'Big panda, Yellow duck, Gorilla');
  assert.equal(J.findCartoon('panda').photo, 'images/panda.webp');
  assert.equal(J.findCartoon('gorilla').photo, 'images/gorilla.webp');
  const menu = J.contactText(J.CONTACT);
  assert.ok(menu.includes('Yellow duck') && !menu.includes('Gorilla,'));
  J.setCartoons([]);
});
test('confirmation, thank you and cancellation are different messages', () => {
  const confirm = J.whatsappText(make()), done = make({ completed: true, remainingMethod: 'Cash' }), thanks = J.whatsappText(done);
  assert.ok(confirm.includes('BOOKING CONFIRMED') && confirm.includes('Remaining amount: ₹3,000'));
  assert.ok(thanks.includes('THANK YOU, Test Customer') && thanks.includes('your birthday on') && thanks.includes('received in full: ₹5,000') && thanks.includes('83471 31966') && !thanks.includes('CONFIRMED'));
  const off = o => J.whatsappText(make({ cancelled: true, ...o }));
  assert.ok(off({}).includes('BOOKING CANCELLED') && off({}).includes('No refund'));
  assert.ok(off({ refundAmount: 1500 }).includes('Refund to be paid to you: ₹1,500'));
  assert.ok(off({ refundAmount: 1500, refundMethod: 'UPI' }).includes('Refund paid: ₹1,500* (UPI)'));
  assert.ok(!off({ advance: 0, advanceMethod: '' }).includes('Refund'));
  for (const t of [confirm, thanks, off({})]) assert.ok(!/undefined|null|false/.test(t) && t.includes('instagram.com/jalsoevent'));
});
test('address parts', () => {
  for (const k of ['building', 'area', 'city']) assert.ok(J.validate(make({ [k]: '' }))[k], k);
  assert.deepEqual(J.validate(make({ nearby: '', state: '', pincode: '' })), {});
  assert.equal(J.addressText(make({ nearby: '', state: '', pincode: '' })), 'A-101 Sample Heights, Adajan, Surat');
  assert.ok(J.validate(make({ pincode: '39500' })).pincode);
  assert.equal(J.addressText({ place: 'Old single address' }), 'Old single address');
});
test('refund cannot be more than the advance', () => {
  assert.ok(J.validate(make({ cancelled: true, refundAmount: 2000, advance: 1000 })).advance);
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
  assert.equal(J.fromBackup(make({ completed: true })).completed, false);
  assert.equal(J.fromBackup({ id: 'x' }), null);
  assert.equal(J.fromBackup(null), null);
});
test('totals count cancelled bookings only as refunds', () => {
  const t = J.totals([make(), make({ remainingMethod: 'Cash' }), make({ cancelled: true, refundAmount: 500 }), make({ cancelled: true, refundAmount: 700, refundMethod: 'UPI' })]);
  assert.deepEqual(t, { active: 2, total: 10000, received: 7000, due: 3000, refunded: 700, toRefund: 500 });
});
test('the PDF can hold any mix of kinds within a date range', () => {
  const list = [make({ id: 'soon' }), make({ id: 'now', eventTime: '12:00' }), make({ id: 'over', eventDate: '2026-12-01' }), make({ id: 'done', eventDate: '2026-12-02', completed: true, remainingMethod: 'Cash' }), make({ id: 'off', cancelled: true, eventDate: '2026-12-30' })];
  const get = (kinds, r) => J.pick(list, kinds, now, r).map(b => b.id);
  assert.deepEqual(get(['upcoming', 'over', 'done', 'cancelled']), ['over', 'done', 'now', 'soon', 'off']);
  assert.deepEqual(get(['done', 'cancelled']), ['done', 'off']);
  assert.deepEqual(get(['upcoming']), ['now', 'soon']);
  assert.deepEqual(get(['over', 'done', 'cancelled'], { by: 'eventDate', from: '2026-12-02', to: '2026-12-30' }), ['done', 'off']);
  assert.deepEqual(get([]), []);
});
test('last 7 days includes today and the six days before', () => {
  assert.deepEqual(J.lastDays(7, new Date('2027-01-03T10:00:00'), 'bookingDate'), { by: 'bookingDate', from: '2026-12-28', to: '2027-01-03' });
});
test('CSV escapes commas and formulas', () => {
  const csv = J.toCSV([make({ name: '=1+1', building: 'A, "B"' })], now);
  assert.ok(csv.includes("'=1+1") && csv.includes('"A, ""B"""'));
});
