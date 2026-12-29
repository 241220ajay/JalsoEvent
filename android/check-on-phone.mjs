// Installs the test app on a virtual phone and checks the parts a plain web view gets wrong.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const APP = 'com.jalsoevent.bookings.test';
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 5e7 });
const sh = c => adb('shell', c).toString();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shot = n => writeFileSync(`phone-${n}.png`, adb('exec-out', 'screencap', '-p'));
async function until(what, check, tries = 40) {
  for (let i = 0; i < tries; i++) { try { const v = await check(); if (v) return v; } catch { /* not yet */ } await sleep(750); }
  shot('failed');
  throw new Error('Timed out: ' + what);
}
const top = () => sh('dumpsys activity activities | grep -E "topResumedActivity|ResumedActivity" | head -2');
function tap(pattern) {
  sh('uiautomator dump /sdcard/ui.xml');
  const ui = sh('cat /sdcard/ui.xml');
  const node = (ui.match(/<node [^>]*>/g) || []).find(n => pattern.test(n) && /enabled="true"/.test(n));
  if (!node) return false;
  const [a, b, c, d] = /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(node).slice(1).map(Number);
  sh(`input tap ${(a + c) >> 1} ${(b + d) >> 1}`);
  return true;
}

adb('install', '-r', process.argv[2]);
sh('logcat -c');
sh(`am start -W -n ${APP}/com.jalsoevent.bookings.MainActivity`);

// Talk to the page inside the app.
const findPage = (app, start) => until('the page to open in ' + app, async () => {
  const pid = sh(`pidof ${app}`).trim();
  adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
  return (await (await fetch('http://127.0.0.1:9333/json')).json()).find(p => p.url.startsWith(start));
}, 80);
const page = await findPage(APP, 'https://jalso.test/');
const ws = new WebSocket(page.webSocketDebuggerUrl.replace(/ws:\/\/[^/]*/, 'ws://127.0.0.1:9333'));
await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
let id = 0;
const waiting = new Map(), problems = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) waiting.get(d.id)(d); else if (d.method === 'Runtime.exceptionThrown') problems.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
const send = (method, params) => new Promise(ok => { waiting.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); });
await send('Runtime.enable');
const js = async code => {
  const r = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description);
  return r.result.result.value;
};
const step = t => console.log('ok  ' + t);

await until('the sign-in page', () => js(`!document.getElementById('loginPage').hidden && !document.getElementById('testBar').hidden`));
assert.equal(await js('window.JALSO_FIREBASE'), null);
shot('1-start'); step('opens in test mode, away from live bookings');

await js(`(() => { const f = document.getElementById('login').elements; f.name.value = 'Test Admin'; f.email.value = 'admin@example.com'; f.password.value = 'sample-pass-1'; document.getElementById('loginBtn').click(); })()`);
await until('sign in', () => js(`!document.getElementById('app').hidden`));
step('creates the admin and signs in');

await js(`(() => { const p = n => String(n).padStart(2, '0'), d = new Date(), t = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  const b = (id, name, o) => Object.assign({ id, bookingDate: t, eventDate: t, eventTime: '23:45', duration: 2, eventType: 'Birthday', place: '', building: 'A-101', area: 'Adajan', nearby: '', city: 'Surat', state: '', pincode: '', costumes: ['panda'], name, mobile: '9876543210', otherMobile: '', total: 5000, helper: false, helperCharge: 0, advance: 2000, advanceMethod: 'UPI', remainingMethod: '', cancelled: false, completed: false, refundAmount: 0, refundMethod: '', files: [], addedBy: 'Test Admin' }, o);
  return window.JalsoStore.restore([b('a', 'Sample Customer A'), b('b', 'ગ્રાહક બે', { cancelled: true })]); })()`);
await until('bookings', () => js(`document.querySelectorAll('.booking').length === 1`));
await sleep(800); shot('2-bookings'); step('shows bookings');

// The phone's back button closes a window on the page, not the app.
await js(`document.getElementById('pdfBtn').click()`);
await until('the PDF window', () => js(`document.getElementById('pdfDialog').open && /^2 /.test(document.getElementById('pdfCount').textContent)`));
shot('3-pdf-choices');
sh('input keyevent KEYCODE_BACK');
await until('back to close the window', () => js(`!document.getElementById('pdfDialog').open`));
assert.match(top(), new RegExp(APP)); step('back button closes the open window and stays in the app');

// Saving files
async function save(click, pattern, start) {
  await js(click);
  await until('the save screen', () => /documentsui/i.test(top()));
  await sleep(1500);
  shot('4-save');
  await until('the save button', () => tap(/text="SAVE"/i));
  await until('to return to the app', () => top().includes(APP));
  const file = await until('the saved file', () => sh(`ls -t /sdcard/Download/ | grep -E '${pattern}' | head -1`).trim());
  await sleep(1000);
  const bytes = adb('exec-out', 'cat', `/sdcard/Download/${file}`);
  assert.ok(bytes.toString('latin1', 0, 5).startsWith(start), file + ' starts with ' + bytes.toString('latin1', 0, 5));
  return [file, bytes];
}
const [pdf, pdfBytes] = await save(`document.getElementById('pdfBtn').click(); document.getElementById('pdfOk').click()`, '^jalso-bookings-.*pdf', '%PDF');
assert.ok(pdfBytes.length > 30000 && pdfBytes.toString('latin1').trimEnd().endsWith('%%EOF'));
step(`saves ${pdf}, ${pdfBytes.length} bytes`);
const [json, jsonBytes] = await save(`document.getElementById('backupBtn').click()`, '^jalso-backup-.*json', '{');
assert.equal(JSON.parse(jsonBytes.toString('utf8')).bookings.length, 2); step(`saves ${json}`);

// Choosing files, needed for payment screenshots
const box = await js(`(() => { document.getElementById('restoreBtn').scrollIntoView({ block: 'center' }); const r = document.getElementById('restoreBtn').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box[0], y: box[1] }] });
await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
await until('the file chooser', () => /documentsui/i.test(top()));
await sleep(1500);
await until('the backup in the list', () => tap(new RegExp(`text="${json.replace(/[.()]/g, '\\$&')}"`)));
await until('the app to read the chosen file', () => js(`document.getElementById('ask').open && document.getElementById('askTitle').textContent`));
assert.match(await js(`document.getElementById('askTitle').textContent`), /Restore 2 bookings/);
await js(`document.querySelector('#askBtns button:last-child').click()`); step('chooses a file from the phone and reads it');

// Links to other apps
async function leaves(click, what) {
  sh('logcat -c');
  await js(click);
  const line = await until(what, () => sh('logcat -d -s ActivityTaskManager:I').split('\n').find(l => l.includes('START') && l.includes(what)));
  await sleep(1200);
  sh(`am start -n ${APP}/com.jalsoevent.bookings.MainActivity`);
  await until('to return to the app', () => top().includes(APP));
  assert.equal(await js('location.host'), 'jalso.test');
  return line;
}
await leaves(`document.querySelector('.booking .wa').click()`, 'wa.me'); step('WhatsApp links open outside the app');
await leaves(`document.querySelector('.booking a[href^="tel:"]').click()`, 'android.intent.action.DIAL'); step('phone numbers open the dialler');

assert.deepEqual(problems, []);
assert.equal(sh(`logcat -d -b crash | grep -c ${APP} || true`).trim(), '0');
shot('5-end'); step('no crashes or page errors');
ws.close();

// The real app: only look at the public sign-in page. Nothing is typed and nobody signs in.
if (process.argv[3]) {
  const LIVE = 'com.jalsoevent.bookings', SITE = 'https://241220ajay.github.io/JalsoEvent/';
  adb('install', '-r', process.argv[3]);
  sh(`am force-stop ${APP}`);
  sh(`am start -W -n ${LIVE}/.MainActivity`);
  const real = new WebSocket((await findPage(LIVE, SITE)).webSocketDebuggerUrl.replace(/ws:\/\/[^/]*/, 'ws://127.0.0.1:9333'));
  await new Promise((ok, no) => { real.onopen = ok; real.onerror = no; });
  const look = code => new Promise(ok => { real.onmessage = m => ok(JSON.parse(m.data).result?.result?.value); real.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: code, returnByValue: true } })); });
  await until('the live sign-in page', () => look(`!document.getElementById('loginPage').hidden && document.getElementById('testBar').hidden && window.JALSO_FIREBASE.projectId === 'jalso-event' && document.querySelector('#loginPage img').naturalWidth > 0`));
  shot('6-live'); step('the real app opens the live sign-in page');
}
process.exit(0);
