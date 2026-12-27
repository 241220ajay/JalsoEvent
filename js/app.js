(function () {
  'use strict';
  const J = window.Jalso;
  const KEY = 'jalso-event-bookings';
  const $ = id => document.getElementById(id);
  const form = $('form');
  const f = form.elements;
  const ADD = '__add__';

  let bookings = [];
  let filter = 'today';
  let editing = null;
  let savedForm = '';

  /* ---------- Saving ---------- */
  function notice(text) { $('storageNotice').textContent = text; $('storageNotice').hidden = !text; }

  function load() {
    let raw = null;
    try {
      raw = localStorage.getItem(KEY);
      const data = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(data)) throw new Error('not a list');
      bookings = data;
    } catch (e) {
      bookings = [];
      if (raw) {
        try { localStorage.setItem(KEY + '-damaged-' + Date.now(), raw); } catch (_) { /* nothing more to do */ }
        notice('Saved bookings could not be read. Use Restore backup to bring them back.');
      } else notice('This browser is blocking storage, so bookings will not be saved. Turn off private browsing or use another browser.');
    }
  }

  // Applies a change to the newest saved list, so a second open tab is never overwritten.
  function commit(change) {
    try {
      const raw = localStorage.getItem(KEY);
      const latest = raw ? JSON.parse(raw) : [];
      const next = change(Array.isArray(latest) ? latest : []);
      localStorage.setItem(KEY, JSON.stringify(next));
      bookings = next;
      render();
      return true;
    } catch (e) {
      notice('The change was not saved because this browser could not store it. Download a backup, then try again.');
      window.scrollTo(0, 0);
      return false;
    }
  }
  const patch = (id, changes) => commit(list => list.map(b => (b.id === id ? Object.assign({}, b, changes) : b)));

  /* ---------- Helpers ---------- */
  function el(tag, props, ...kids) {
    const n = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (k in n) n[k] = v; else n.setAttribute(k, v);
    });
    kids.flat().forEach(k => { if (k != null && k !== false) n.append(k); });
    return n;
  }
  const rupees = n => '₹' + n.toLocaleString('en-IN');
  const day = (d, o) => d.toLocaleDateString('en-IN', o);
  const time = d => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
  const phone = m => m.slice(0, 5) + ' ' + m.slice(5);
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  let toastTimer;
  function toast(text) {
    $('toast').textContent = text; $('toast').classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2500);
  }

  // Shows a small question; resolves to the chosen value, or null if dismissed.
  function ask(title, text, choices) {
    return new Promise(resolve => {
      const d = $('ask');
      let answer = null;
      $('askTitle').textContent = title; $('askText').textContent = text;
      $('askBtns').replaceChildren(...choices.map(c => el('button', { type: 'button', className: 'btn ' + (c.style || 'plain'), textContent: c.label, onclick: () => { answer = c.value; d.close(); } })));
      d.onclose = () => resolve(answer);
      d.showModal();
    });
  }

  /* ---------- List ---------- */
  const TAGS = { upcoming: 'Upcoming', live: 'Happening now', 'event-done': 'Event completed', 'order-done': 'Order completed', cancelled: 'Cancelled' };

  function row(b, now) {
    const st = J.status(b, now), start = J.startOf(b), left = J.remaining(b), owed = J.due(b);
    const act = (label, fn, style) => el('button', { type: 'button', className: 'btn ' + (style || 'plain'), onclick: fn }, label);
    const isToday = b.eventDate === J.dateKey(now);
    const lastLabel = b.remainingMethod && left > 0 ? 'Remaining, paid by ' + b.remainingMethod : 'Remaining';
    return el('article', { className: 'booking' + (b.cancelled ? ' is-cancelled' : '') },
      el('div', { className: 'when' },
        el('strong', {}, time(start)),
        el('span', {}, isToday ? 'Today' : day(start, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })),
        el('span', {}, plural(b.duration, 'hour'))),
      el('div', { className: 'pics' }, b.costumes.map(id => J.COSTUMES.some(c => c.id === id) && el('img', { src: 'images/' + id + '.webp', alt: '' }))),
      el('div', { className: 'what' },
        el('span', { className: 'tag ' + st }, TAGS[st]),
        el('h3', {}, b.name),
        el('p', {}, J.costumeNames(b) + ' for ' + b.eventType),
        el('p', { className: 'muted' }, b.place),
        el('p', {},
          el('a', { href: 'tel:+91' + b.mobile }, phone(b.mobile)),
          b.otherMobile && el('a', { href: 'tel:+91' + b.otherMobile }, phone(b.otherMobile)),
          el('a', { href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(b.place), target: '_blank', rel: 'noopener noreferrer' }, 'Open map')),
        el('p', { className: 'muted' }, 'Booked on ' + day(new Date(b.bookingDate + 'T00:00:00'), { day: 'numeric', month: 'short', year: 'numeric' }))),
      el('div', { className: 'money' }, el('dl', {},
        el('dt', {}, 'Total'), el('dd', {}, rupees(b.total)),
        b.helper && [el('dt', {}, 'Helper'), el('dd', {}, rupees(b.helperCharge))],
        el('dt', {}, b.advance ? 'Advance, ' + b.advanceMethod : 'Advance'), el('dd', {}, rupees(b.advance)),
        el('dt', { className: 'last' }, lastLabel), el('dd', { className: 'last' + (owed ? ' owed' : '') }, rupees(left)))),
      el('div', { className: 'acts' },
        owed > 0 && act('Receive ' + rupees(owed), () => receive(b), 'red'),
        act('Edit', () => openForm(b)),
        b.cancelled ? act('Undo cancel', () => patch(b.id, { cancelled: false }) && toast('Booking is active again')) : act('Cancel booking', () => cancel(b)),
        b.cancelled && act('Delete', () => remove(b))));
  }

  function render() {
    const now = new Date();
    const today = J.select(bookings, 'today', now);
    const sum = list => list.reduce((t, b) => t + J.due(b), 0);
    $('dayTitle').textContent = day(now, { weekday: 'long', day: 'numeric', month: 'long' });
    $('daySummary').textContent = today.length ? plural(today.length, 'event') + ' today, ' + (sum(today) ? rupees(sum(today)) + ' to collect' : 'all payments received') : 'No events today';

    const box = $('filters');
    if (!box.children.length) J.FILTERS.forEach(x => box.append(el('button', { type: 'button', onclick: () => { filter = x.id; render(); } }, x.name, el('b', {}))));
    J.FILTERS.forEach((x, i) => {
      box.children[i].setAttribute('aria-pressed', String(x.id === filter));
      box.children[i].lastChild.textContent = J.select(bookings, x.id, now).length;
    });

    const query = $('search').value.trim();
    const shown = J.select(bookings, filter, now, query);
    $('listSummary').textContent = shown.length ? plural(shown.length, 'booking') + (sum(shown) ? ', ' + rupees(sum(shown)) + ' remaining' : '') : '';
    $('list').replaceChildren(...(shown.length ? shown.map(b => row(b, now)) : [empty(query, now)]));
  }

  function empty(query, now) {
    const box = (h, p, btn) => el('div', { className: 'empty' }, el('h2', {}, h), el('p', { className: 'muted' }, p), btn);
    const add = el('button', { type: 'button', className: 'btn red', onclick: () => openForm() }, 'New booking');
    if (query) return box('No match for “' + query + '”', 'Check the spelling, or choose All to search every booking.');
    if (!bookings.length) return box('No bookings yet', 'Add your first booking and it will show here on the day of the event.', add);
    if (filter === 'today') {
      const next = J.select(bookings, 'upcoming', now)[0];
      return box('No events today', next ? 'Next is ' + next.name + ' on ' + day(J.startOf(next), { weekday: 'long', day: 'numeric', month: 'long' }) + ' at ' + time(J.startOf(next)) + '.' : 'There are no upcoming events either.', add);
    }
    return box({ upcoming: 'No upcoming events', due: 'No payments remaining', 'event-done': 'No completed events yet', 'order-done': 'No completed orders yet', cancelled: 'No cancelled bookings' }[filter],
      { upcoming: 'New bookings with a future date show here.', due: 'Every active booking is fully paid.', 'event-done': 'Events move here when their time is over.', 'order-done': 'Orders move here when the event is over and fully paid.', cancelled: 'Bookings you cancel show here.' }[filter]);
  }

  async function receive(b) {
    const m = await ask('Receive ' + rupees(J.due(b)), 'How did ' + b.name + ' pay the remaining amount?', J.METHODS.map(x => ({ label: x, value: x, style: 'gold' })).concat({ label: 'Not yet', value: null }));
    if (m && patch(b.id, { remainingMethod: m })) toast('Payment received by ' + m);
  }
  async function cancel(b) {
    const ok = await ask('Cancel this booking?', b.name + ', ' + day(J.startOf(b), { day: 'numeric', month: 'long' }) + '.' + (b.advance ? ' An advance of ' + rupees(b.advance) + ' was paid.' : '') + ' You can undo this from the Cancelled list.',
      [{ label: 'Cancel booking', value: true, style: 'red' }, { label: 'Keep booking', value: null }]);
    if (ok && patch(b.id, { cancelled: true })) toast('Booking cancelled');
  }
  async function remove(b) {
    const ok = await ask('Delete this booking for good?', 'The record for ' + b.name + ' will be removed. This cannot be undone.', [{ label: 'Delete', value: true, style: 'red' }, { label: 'Keep it', value: null }]);
    if (ok && commit(list => list.filter(x => x.id !== b.id))) toast('Booking deleted');
  }

  /* ---------- Form ---------- */
  const options = (sel, list) => sel.replaceChildren(...list.map(([value, label]) => el('option', { value }, label)));
  J.COSTUMES.forEach(c => $('costumes').append(el('label', {}, el('input', { type: 'checkbox', name: 'costumes', value: c.id }), el('img', { src: 'images/' + c.id + '.webp', alt: '' }), el('span', {}, c.name))));
  options(f.advanceMethod, [['', 'Choose']].concat(J.METHODS.map(m => [m, m])));
  options(f.remainingMethod, [['', 'Not received yet']].concat(J.METHODS.map(m => [m, 'Received by ' + m])));

  const num = v => (v.trim() === '' ? NaN : Number(v));

  function read() {
    const helper = f.helper.value === 'yes';
    const advance = f.advance.value.trim() === '' ? 0 : Number(f.advance.value);
    return {
      bookingDate: f.bookingDate.value, eventDate: f.eventDate.value, eventTime: f.eventTime.value, duration: num(f.duration.value),
      eventType: (f.eventType.value === ADD ? f.newType.value : f.eventType.value).trim(), place: f.place.value.trim(),
      costumes: [...form.querySelectorAll('[name=costumes]:checked')].map(x => x.value),
      name: f.name.value.trim(), mobile: J.cleanMobile(f.mobile.value), otherMobile: J.cleanMobile(f.otherMobile.value),
      total: num(f.total.value), helper, helperCharge: helper ? num(f.helperCharge.value) : 0,
      advance, advanceMethod: advance > 0 ? f.advanceMethod.value : '', remainingMethod: f.remainingMethod.value
    };
  }

  function sync() {
    const b = read();
    $('newTypeWrap').hidden = f.eventType.value !== ADD;
    $('helperWrap').hidden = !b.helper;
    const total = b.total || 0, charge = b.helperCharge || 0, adv = b.advance || 0;
    $('sumText').textContent = 'Remaining: total ' + rupees(total) + (b.helper ? ' + helper ' + rupees(charge) : '') + ' − advance ' + rupees(adv);
    $('sumValue').textContent = rupees(total + charge - adv);
  }

  function showErrors(errors) {
    form.querySelectorAll('.err').forEach(x => x.remove());
    form.querySelectorAll('.bad').forEach(x => {
      x.classList.remove('bad');
      x.querySelectorAll('[aria-invalid]').forEach(i => { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); });
    });
    Object.entries(errors).forEach(([k, msg]) => {
      const box = form.querySelector('[data-field="' + (k === 'eventType' && f.eventType.value === ADD ? 'newType' : k) + '"]');
      box.classList.add('bad');
      box.append(el('span', { className: 'err', id: 'err-' + k }, msg));
      const input = box.querySelector('input,select,textarea');
      input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', 'err-' + k);
    });
    const n = Object.keys(errors).length;
    $('formError').textContent = n ? plural(n, 'field') + ' to fix' : '';
    const first = form.querySelector('.bad input, .bad select, .bad textarea');
    if (first) { first.focus({ preventScroll: true }); first.closest('.bad').scrollIntoView({ block: 'center' }); }
  }

  function openForm(b) {
    editing = b ? b.id : null;
    form.reset(); showErrors({});
    const types = [...new Set(J.EVENT_TYPES.concat(bookings.map(x => x.eventType)))];
    options(f.eventType, [['', 'Choose']].concat(types.map(t => [t, t]), [[ADD, 'Add new type']]));
    const v = b || { bookingDate: J.dateKey(new Date()), costumes: [], helper: false };
    ['bookingDate', 'eventDate', 'eventTime', 'duration', 'eventType', 'place', 'name', 'mobile', 'otherMobile', 'total', 'advance', 'advanceMethod', 'remainingMethod'].forEach(k => { f[k].value = v[k] == null ? '' : v[k]; });
    f.helperCharge.value = v.helper ? v.helperCharge : '';
    f.helper.value = v.helper ? 'yes' : 'no';
    form.querySelectorAll('[name=costumes]').forEach(x => { x.checked = v.costumes.includes(x.value); });
    $('formTitle').textContent = b ? 'Edit booking' : 'New booking';
    sync();
    savedForm = JSON.stringify(read());
    $('formDialog').showModal();
    form.querySelector('.sheet-body').scrollTop = 0;
  }

  async function closeForm() {
    if (JSON.stringify(read()) !== savedForm) {
      const ok = await ask('Close without saving?', 'The details you entered will be lost.', [{ label: 'Close without saving', value: true, style: 'red' }, { label: 'Keep editing', value: null }]);
      if (!ok) return;
    }
    $('formDialog').close();
  }

  form.addEventListener('input', sync);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const b = read(), errors = J.validate(b);
    showErrors(errors);
    if (Object.keys(errors).length) return;
    const id = editing || Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    const ok = commit(list => (editing && list.some(x => x.id === id)
      ? list.map(x => (x.id === id ? Object.assign({}, x, b) : x))
      : list.concat(Object.assign({ id, cancelled: false }, b))));
    if (!ok) { $('formError').textContent = 'Not saved. This browser could not store the booking.'; return; }
    $('formDialog').close();
    const now = new Date(), saved = bookings.find(x => x.id === id);
    if (!J.select([saved], filter, now, $('search').value).length) {
      $('search').value = '';
      filter = ['today', 'upcoming', 'cancelled', 'event-done'].find(x => J.select([saved], x, now).length) || 'all';
      render();
    }
    toast('Booking saved');
  });
  $('newBtn').onclick = () => openForm();
  $('closeForm').onclick = closeForm;
  $('formDialog').addEventListener('cancel', e => { if (e.target === $('formDialog')) { e.preventDefault(); closeForm(); } });
  $('search').addEventListener('input', render);

  /* ---------- Backup ---------- */
  function download(name, type, text) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = el('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  const stamp = () => J.dateKey(new Date());
  $('backupBtn').onclick = () => download('jalso-backup-' + stamp() + '.json', 'application/json', JSON.stringify({ app: 'jalso-event', version: 1, bookings }, null, 2));
  $('csvBtn').onclick = () => download('jalso-bookings-' + stamp() + '.csv', 'text/csv;charset=utf-8', J.toCSV(J.select(bookings, 'all', new Date()), new Date()));
  $('restoreBtn').onclick = () => $('restoreFile').click();
  $('restoreFile').onchange = async e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    let list;
    try { list = JSON.parse(await file.text()).bookings; if (!Array.isArray(list)) throw new Error(); }
    catch (_) { await ask('This is not a Jalso backup', 'Choose the .json file you got from Download backup.', [{ label: 'OK', value: null, style: 'gold' }]); return; }
    const good = list.map(J.fromBackup).filter(Boolean), skipped = list.length - good.length;
    if (!good.length) { await ask('Nothing to restore', 'This backup has no usable bookings.', [{ label: 'OK', value: null, style: 'gold' }]); return; }
    const ok = await ask('Restore ' + plural(good.length, 'booking') + '?', 'Bookings already here are kept. If the same booking is in both, the backup version replaces it.' + (skipped ? ' ' + plural(skipped, 'damaged booking') + ' will be skipped.' : ''),
      [{ label: 'Restore', value: true, style: 'red' }, { label: 'Not now', value: null }]);
    if (ok && commit(cur => { const m = new Map(cur.map(b => [b.id, b])); good.forEach(b => m.set(b.id, b)); return [...m.values()]; })) { notice(''); toast('Backup restored'); }
  };

  /* ---------- Start ---------- */
  load(); render();
  window.addEventListener('storage', e => { if (e.key === KEY) { load(); render(); } });
  // Keep "today" and event status correct while the page stays open.
  setInterval(() => { if (!document.querySelector('dialog[open]')) render(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
})();
