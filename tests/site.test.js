// Checks the website files themselves, so a broken or unsafe change is caught before it goes live.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const J = require('../js/logic.js');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const list = (dir = '') => fs.readdirSync(path.join(root, dir), { withFileTypes: true })
  .filter(x => !['.git', 'node_modules'].includes(x.name))
  .flatMap(x => (x.isDirectory() ? list(path.join(dir, x.name)) : [path.join(dir, x.name)]));

test('every file the page uses exists', () => {
  const used = [...read('index.html').matchAll(/(?:src|href)="(?!https?:|#)([^"]+)"/g)].map(m => m[1])
    .concat([...read('css/style.css').matchAll(/url\(\.\.\/([^)]+)\)/g)].map(m => m[1]), J.allCartoons().map(c => c.photo), 'js/vendor/firebase.js');
  assert.ok(used.length > 15);
  assert.deepEqual(used.filter(f => !fs.existsSync(path.join(root, f))), []);
});
test('every element the code looks up is on the page', () => {
  const html = read('index.html');
  const ids = [...read('js/app.js').matchAll(/\$\('([A-Za-z]+)'\)/g)].map(m => m[1]);
  assert.deepEqual([...new Set(ids)].filter(id => !html.includes('id="' + id + '"')), []);
});
test('the live site is connected to the shared database', () => {
  const window = {};
  new Function('window', read('js/config.js'))(window);
  assert.equal(window.JALSO_FIREBASE && window.JALSO_FIREBASE.projectId, 'jalso-event');
  const at = hostname => { const w = { location: { hostname } }; new Function('window', read('js/config.js'))(w); return !!w.JALSO_FIREBASE; };
  assert.ok(at('241220ajay.github.io') && at('jalsoevent.in') && at('localhost'), 'real addresses use the live database');
  assert.ok(!at('raw.githack.com') && !at('jalso.test'), 'test copies do not');
});
test('no customer data or private email is in the repository', () => {
  assert.deepEqual(list().filter(f => /jalso-(backup|bookings)-|serviceAccount|\.env$/i.test(f)), []);
  assert.ok(read('firestore.rules').includes("'OWNER-EMAIL-HERE'"), 'keep the real owner email only in the Firebase console');
});
