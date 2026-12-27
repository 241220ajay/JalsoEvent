const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../js/i18n.js');
const J = require('../js/logic.js');
const file = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('every translation keeps its placeholders', () => {
  for (const [en, gu] of Object.entries(I.GU)) assert.deepEqual((gu.match(/\{\d\}/g) || []).sort(), (en.match(/\{\d\}/g) || []).sort(), en);
});
test('all page text has a Gujarati translation', () => {
  const html = file('index.html').replace(/<script[\s\S]*?<\/script>|<span lang[\s\S]*?<\/span>|<style[\s\S]*?<\/style>/g, '');
  const texts = [...html.matchAll(/>([^<>]+)</g), ...html.matchAll(/(?:placeholder|aria-label|alt)="([^"]+)"/g)].map(m => m[1].trim()).filter(t => /[A-Za-z]/.test(t));
  assert.deepEqual([...new Set(texts)].filter(t => I.tr('gu', t) === t && t !== 'UPI'), []);
});
test('all errors have a Gujarati translation', () => {
  const texts = [...file('js/store.js').matchAll(/fail\('([^']+)'\)/g), ...file('js/store.js').matchAll(/'auth\/[a-z-]+': '([^']+)'/g), ...file('js/logic.js').matchAll(/(?:e\.\w+ = |\? )'([A-Z][^']+\.)'/g), ...file('js/app.js').matchAll(/(?:friendly|bad)\('([^']+)'\)/g)].map(m => m[1]);
  assert.ok(texts.length > 30);
  assert.deepEqual([...new Set(texts)].filter(t => I.tr('gu', t) === t), []);
  assert.equal(I.tr('gu', 'Mobile number must be 10 digits. This has 5.'), 'મોબાઇલ નંબર 10 આંકડાનો હોવો જોઈએ. આમાં 5 છે.');
});
test('unknown text and English stay as they are', () => {
  assert.equal(I.tr('gu', 'Some customer'), 'Some customer');
  assert.equal(I.tr('en', 'Today'), 'Today');
});
test('Gujarati messages', () => {
  const b = { id: 'a', bookingDate: '2026-12-20', eventDate: '2026-12-27', eventTime: '19:00', duration: 2, eventType: 'Birthday', building: 'A-101', area: 'Adajan', nearby: 'City Garden', city: 'Surat', costumes: ['panda'], name: 'Test Customer', mobile: '9876543210', total: 5000, advance: 2000, advanceMethod: 'Cash', remainingMethod: '' };
  const kinds = [J.whatsappText(b, null, 'gu'), J.whatsappText({ ...b, completed: true, remainingMethod: 'UPI' }, null, 'gu'), J.whatsappText({ ...b, cancelled: true, refundAmount: 500 }, null, 'gu'), J.contactText(J.CONTACT, 'gu')];
  assert.ok(kinds[0].includes('કન્ફર્મ') && kinds[0].includes('7:00 pm (રાત)') && kinds[0].includes('(રોકડ)') && kinds[1].includes('આભાર, Test Customer') && kinds[2].includes('રદ') && kinds[2].includes('₹500'));
  for (const t of kinds) assert.ok(!/undefined|null|false|\{\d\}/.test(t) && !/Booking|Event:|Contact:|Night|Panda/.test(t), t);
});
