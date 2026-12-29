(function () {
  'use strict';
  const J = window.Jalso;
  const $ = id => document.getElementById(id);
  const form = $('form');
  const f = form.elements;
  const ADD = '__add__';

  const store = window.JalsoStore;
  const I18N = window.JalsoI18n, LANG_KEY = 'jalso-event-language';
  let lang = 'en', messageLang = 'en', nextLang = null;
  try { if (localStorage.getItem(LANG_KEY) === 'gu') lang = 'gu'; } catch (e) { /* English */ }
  const T = text => I18N.tr(lang, text);
  const F = (key, ...args) => I18N.fill(lang, key, ...args);
  // For names and other typed text, which must never be translated.
  const raw = text => document.createTextNode(text);
  let me = null;
  let users = [];
  let stops = [];
  let contact = J.CONTACT;
  let bookings = [];
  let filter = 'today';
  let editing = null;
  let savedForm = '';

  function notice(text) { $('storageNotice').textContent = T(text); $('storageNotice').hidden = !text; }
  const isAdmin = () => me && me.role === 'admin';

  // Runs a change; shows the message when it works, or the reason when it does not.
  async function run(change, done) {
    try { await change(); notice(''); if (done) toast(done); return true; }
    catch (e) { notice(e.friendly ? e.message : 'Something went wrong. Reload the page and try again.'); window.scrollTo(0, 0); return false; }
  }
  const patch = (id, changes, done) => run(() => store.updateBooking(id, changes), done);

  /* ---------- Helpers ---------- */
  function el(tag, props, ...kids) {
    const n = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (k in n) n[k] = k === 'textContent' ? T(v) : v; else n.setAttribute(k, v);
    });
    kids.flat(Infinity).forEach(k => { if (k != null && k !== false) n.append(typeof k === 'string' ? T(k) : k); });
    return n;
  }
  const range = () => ({ by: $('dateBy').value, from: $('dateFrom').value, to: $('dateTo').value });
  const hasRange = () => !!($('dateFrom').value || $('dateTo').value);
  function setRange(from, to) { $('dateFrom').value = from; $('dateTo').value = to; }
  const rupees = n => '₹' + n.toLocaleString('en-IN');
  const day = (d, o) => d.toLocaleDateString(lang === 'gu' ? 'gu-IN' : 'en-IN', o);
  const time = d => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
  const phone = m => m.slice(0, 5) + ' ' + m.slice(5);
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  let toastTimer;
  function toast(text) {
    $('toast').textContent = T(text); $('toast').classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2500);
  }

  // Shows a small question; resolves to the chosen value, or null if dismissed.
  function ask(title, text, choices) {
    return new Promise(resolve => {
      const d = $('ask');
      let answer = null;
      $('askTitle').textContent = T(title); $('askText').textContent = T(text);
      $('askBtns').replaceChildren(...choices.map(c => c.href ? el('a', { className: 'btn ' + c.style, href: c.href, target: '_blank', rel: 'noopener noreferrer', onclick: () => { answer = c.value; setTimeout(() => d.close()); } }, c.label) : el('button', { type: 'button', className: 'btn ' + (c.style || 'plain'), textContent: c.label, onclick: () => { answer = c.value; d.close(); } })));
      d.onclose = () => resolve(answer);
      d.showModal();
    });
  }

  // Offers the customer message that fits what just happened. WhatsApp opens with it written; the user presses send.
  const MESSAGES = {
    confirm: { button: 'Send confirmation', title: 'Booking saved', text: 'Send the confirmation to ' },
    thanks: { button: 'Send thank you', title: 'Order completed', text: 'Send a thank you message to ' },
    cancelled: { button: 'Send cancellation', title: 'Booking cancelled', text: 'Send the cancellation to ' }
  };
  function offerMessage(b) {
    const m = MESSAGES[J.messageKind(b)];
    ask(m.title, m.text + b.name + ' on WhatsApp?', [{ label: m.button, value: true, style: 'wa', href: J.whatsappLink(b, contact, messageLang) }, { label: 'Not now', value: null }]);
  }

  /* ---------- List ---------- */
  const TAGS = { upcoming: 'Upcoming', live: 'Happening now', over: 'To complete', done: 'Order completed', cancelled: 'Cancelled' };
  const KINDS = { advance: 'Advance proof', remaining: 'Payment proof', refund: 'Refund proof' };

  function row(b, now) {
    const st = J.status(b, now), start = J.startOf(b), left = J.remaining(b), owed = J.due(b);
    const act = (label, fn, style) => el('button', { type: 'button', className: 'btn ' + (style || 'plain'), onclick: fn }, label);
    const isToday = b.eventDate === J.dateKey(now);
    const lastLabel = b.remainingMethod && left > 0 ? 'Remaining, paid by ' + b.remainingMethod : 'Remaining';
    return el('article', { className: 'booking' + (b.cancelled ? ' is-cancelled' : '') },
      el('div', { className: 'when' },
        el('strong', {}, time(start)),
        el('span', {}, isToday ? 'Today' : day(J.eventDay(b), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })),
        J.afterMidnight(b) && el('span', {}, 'After midnight, ' + day(start, { day: 'numeric', month: 'short' })),
        el('span', {}, T(J.periodOf(b)) + ', ' + T(plural(b.duration, 'hour')))),
      el('div', { className: 'pics' }, b.costumes.map(id => { const c = J.findCartoon(id); return c && c.photo && el('img', { src: c.photo, alt: '' }); })),
      el('div', { className: 'what' },
        el('span', { className: 'tag ' + st }, TAGS[st]),
        el('h3', {}, raw(b.name)),
        el('p', {}, raw(F('{0} for {1}', J.costumeNames(b, lang), T(b.eventType)))),
        el('p', { className: 'muted' }, raw(J.addressText(b, false, lang))),
        el('p', {},
          el('a', { href: 'tel:+91' + b.mobile }, phone(b.mobile)),
          b.otherMobile && el('a', { href: 'tel:+91' + b.otherMobile }, phone(b.otherMobile)),
          el('a', { href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(J.addressText(b, true)), target: '_blank', rel: 'noopener noreferrer' }, 'Open map')),
        el('p', { className: 'muted' }, raw(F(b.addedBy ? 'Booked on {0} by {1}' : 'Booked on {0}', day(new Date(b.bookingDate + 'T00:00:00'), { day: 'numeric', month: 'short', year: 'numeric' }), b.addedBy))),
        (b.files || []).length > 0 && el('p', { className: 'files' }, b.files.map((x, i) => el('button', { type: 'button', title: x.name, onclick: () => viewFile(x) }, T(KINDS[x.kind] || 'File') + (b.files.filter(y => y.kind === x.kind).length > 1 ? ' ' + (b.files.slice(0, i).filter(y => y.kind === x.kind).length + 1) : ''))))),
      el('div', { className: 'money' }, el('dl', {},
        el('dt', {}, 'Total'), el('dd', {}, rupees(b.total)),
        el('dt', {}, b.advance ? 'Advance, ' + b.advanceMethod : 'Advance'), el('dd', {}, rupees(b.advance)),
        el('dt', { className: 'last' }, lastLabel), el('dd', { className: 'last' + (owed ? ' owed' : '') }, rupees(left)),
        b.helper && [el('dt', {}, 'Helper charge, separate'), el('dd', {}, rupees(b.helperCharge))],
        b.cancelled && J.paid(b) > 0 && [el('dt', {}, !b.refundAmount ? 'No refund' : b.refundMethod ? 'Refunded by ' + b.refundMethod : 'Refund to give'), el('dd', { className: b.refundAmount && !b.refundMethod ? 'owed' : '' }, rupees(b.refundAmount || 0))])),
      el('div', { className: 'acts' },
        !b.cancelled && !b.completed && b.eventDate <= J.dateKey(now) && act('Complete order', () => complete(b), 'red'),
        b.cancelled && b.refundAmount > 0 && !b.refundMethod && act('Give refund ' + rupees(b.refundAmount), () => giveRefund(b), 'red'),
        owed > 0 && act('Receive ' + rupees(owed), () => receive(b), b.completed ? 'red' : 'gold'),
        el('a', { className: 'btn wa', href: J.whatsappLink(b, contact, messageLang), target: '_blank', rel: 'noopener noreferrer' }, MESSAGES[J.messageKind(b)].button),
        act('Edit', () => openForm(b)),
        b.completed && act('Undo complete', () => patch(b.id, { completed: false }, 'Order is open again')),
        b.cancelled ? act('Undo cancel', () => undoCancel(b)) : !b.completed && act('Cancel booking', () => cancel(b)),
        b.cancelled && isAdmin() && act('Delete', () => remove(b))));
  }

  function render() {
    if (!me) return;
    const now = new Date();
    const today = J.select(bookings, 'today', now);
    const sum = list => list.reduce((t, b) => t + J.due(b), 0);
    $('dayTitle').textContent = day(now, { weekday: 'long', day: 'numeric', month: 'long' });
    const waiting = J.select(bookings, 'over', now).length;
    $('daySummary').textContent = [today.length ? plural(today.length, 'event') + ' today' : 'No events today',
      today.length && (sum(today) ? rupees(sum(today)) + ' to collect' : 'all payments received'),
      waiting && plural(waiting, 'order') + ' to complete'].filter(Boolean).map(T).join(', ');

    const box = $('filters');
    if (!box.children.length) J.FILTERS.forEach(x => box.append(el('button', { type: 'button', onclick: () => { filter = x.id; if (x.id === 'today') setRange('', ''); render(); } }, x.name, el('b', {}))));
    J.FILTERS.forEach((x, i) => {
      box.children[i].setAttribute('aria-pressed', String(x.id === filter));
      box.children[i].lastChild.textContent = J.select(bookings, x.id, now, '', x.id === 'today' ? null : range()).length;
    });
    $('clearDates').hidden = !hasRange();

    const query = $('search').value.trim();
    const shown = J.select(bookings, filter, now, query, range());
    $('listSummary').textContent = shown.length ? T(plural(shown.length, 'booking')) + (sum(shown) ? ', ' + F('{0} remaining', rupees(sum(shown))) : '') : '';
    $('list').replaceChildren(...(shown.length ? shown.map(b => row(b, now)) : [empty(query, now)]));
  }

  function empty(query, now) {
    const box = (h, p, btn) => el('div', { className: 'empty' }, el('h2', {}, h), el('p', { className: 'muted' }, p), btn);
    const add = el('button', { type: 'button', className: 'btn red', onclick: () => openForm() }, 'New booking');
    if (query) return box('No match for “' + query + '”', 'Check the spelling, or choose All to search every booking.');
    if (hasRange()) return box('No bookings in these dates', 'Change the dates, choose All, or clear the dates.');
    if (!bookings.length) return box('No bookings yet', 'Add your first booking and it will show here on the day of the event.', add);
    if (filter === 'today') {
      const next = J.select(bookings, 'upcoming', now)[0];
      return box('No events today', next ? raw(F('Next is {0} on {1} at {2}.', next.name, day(J.startOf(next), { weekday: 'long', day: 'numeric', month: 'long' }), time(J.startOf(next)))) : 'There are no upcoming events either.', add);
    }
    return box({ upcoming: 'No upcoming events', over: 'Nothing to complete', due: 'No payments remaining', done: 'No completed orders yet', cancelled: 'No cancelled bookings' }[filter],
      { upcoming: 'New bookings with a future date show here.', over: 'When an event’s time is over it waits here until you press Complete order and add the payment details.', due: 'Every active booking is fully paid.', done: 'Orders show here only after you press Complete order and add the payment details.', cancelled: 'Bookings you cancel show here.' }[filter]);
  }

  /* ---------- Payment files ---------- */
  const FILE_TYPES = { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
  const friendly = text => Object.assign(new Error(text), { friendly: true });
  const asDataURL = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });

  async function withImage(file, use) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url;
      try { await img.decode(); } catch (e) { throw friendly(file.name + ' could not be opened. Choose a JPG or PNG picture.'); }
      return use(img);
    } finally { URL.revokeObjectURL(url); }
  }
  // Photos become a smaller JPG, so they load fast and fit the free database. Other files are kept as they are.
  async function prepare(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    if (FILE_TYPES[ext]) {
      if (file.size > 700 * 1024) throw friendly(file.name + ' is too big. PDF and Word files can be up to 700 KB. A screenshot of it will also work.');
      return { type: FILE_TYPES[ext], data: 'data:' + FILE_TYPES[ext] + ';base64,' + (await asDataURL(file)).split(',')[1] };
    }
    if (!['jpg', 'jpeg', 'png'].includes(ext)) throw friendly(file.name + ' cannot be added. Use JPG, PNG, PDF or Word.');
    return withImage(file, img => {
      let size = 1600;
      for (;;) {
        const scale = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight));
        const c = el('canvas', { width: Math.max(1, Math.round(img.naturalWidth * scale)), height: Math.max(1, Math.round(img.naturalHeight * scale)) });
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        const data = c.toDataURL('image/jpeg', 0.8);
        if (data.length < 500000 || size < 500) return { type: 'image/jpeg', data };
        size *= 0.75;
      }
    });
  }
  async function upload(bookingId, files, kind) {
    if (files.length > 5) throw friendly('Add up to 5 files at a time.');
    const ready = [];
    for (const file of files) ready.push(Object.assign({ id: store.newId(), name: file.name.slice(0, 100) }, await prepare(file)));
    for (const x of ready) await store.addFile({ id: x.id, bookingId, type: x.type, data: x.data });
    return ready.map(x => ({ id: x.id, name: x.name, type: x.type, kind }));
  }
  async function viewFile(x) {
    let file;
    if (!(await run(async () => { file = await store.getFile(x.id); if (!file) throw friendly('This file is not available on this device.'); }))) return;
    if (file.type === 'image/jpeg') { $('viewerTitle').textContent = T(KINDS[x.kind]); $('viewerImg').src = file.data; $('viewer').showModal(); return; }
    const bytes = Uint8Array.from(atob(file.data.split(',')[1]), c => c.charCodeAt(0));
    download(x.name, file.type, bytes);
  }
  $('closeViewer').onclick = () => $('viewer').close();
  $('viewer').addEventListener('close', () => $('viewerImg').removeAttribute('src'));

  /* ---------- Payments, completing and cancelling ---------- */
  const payForm = $('payForm'), P = payForm.elements;
  let paySave = null, payBusy = false, payOptions = null;
  const choice = (name, value, label) => el('label', {}, el('input', { type: 'radio', name, value }), el('span', {}, label));
  const picks = name => { const x = payForm.querySelector('[name=' + name + ']:checked'); return x ? x.value : ''; };

  // o: { title, text, ok, advance (asks about a refund), legend, later (label for "not yet"), save(answer) }
  function openPay(o) {
    payForm.reset(); payOptions = o; paySave = o.save;
    $('payTitle').textContent = T(o.title); $('payText').textContent = T(o.text); $('payOk').textContent = T(o.ok); $('payError').textContent = '';
    $('methodLegend').textContent = T(o.legend);
    $('refundLegend').textContent = T('Does the ' + o.what + ' need a refund?');
    $('refundChoices').replaceChildren(...(o.advance ? [choice('refund', 'no', 'No refund'), choice('refund', 'full', 'Yes, full ' + o.what + ' ' + rupees(o.advance)), choice('refund', 'part', 'Yes, part of it')] : []));
    $('methodChoices').replaceChildren(...J.METHODS.map(m => choice('method', m, m)), ...(o.later ? [choice('method', 'later', o.later)] : []));
    syncPay();
    $('pay').showModal();
  }
  function syncPay() {
    const refund = picks('refund'), asks = !!payOptions.advance;
    $('refundBox').hidden = !asks;
    $('refundAmountWrap').hidden = refund !== 'part';
    $('methodBox').hidden = !!payOptions.paidAlready || (asks && (!refund || refund === 'no'));
    $('payFilesWrap').hidden = !payOptions.paidAlready && ($('methodBox').hidden || !picks('method') || picks('method') === 'later');
  }
  payForm.addEventListener('input', () => { $('payError').textContent = ''; syncPay(); });
  payForm.addEventListener('submit', async e => {
    e.preventDefault();
    if (payBusy) return;
    const o = payOptions, refund = picks('refund'), bad = text => { $('payError').textContent = T(text); };
    let amount = 0;
    if (o.advance) {
      if (!refund) return bad('Choose if a refund is needed.');
      amount = refund === 'full' ? o.advance : refund === 'part' ? Number(P.refundAmount.value) : 0;
      if (refund === 'part' && !(amount > 0 && amount <= o.advance)) return bad('Enter a refund from ₹1 to ' + rupees(o.advance) + '.');
    }
    const asked = !$('methodBox').hidden, method = picks('method');
    if (asked && !method) return bad('Choose how it was paid.');
    payBusy = true; $('payOk').disabled = true;
    try {
      const result = await paySave({ amount, method: asked && method !== 'later' ? method : '', files: $('payFilesWrap').hidden ? [] : P.files.files });
      $('pay').close(); notice('');
      if (o.offer) offerMessage(result); else toast(o.done);
    } catch (err) { bad(err.friendly ? err.message : 'Not saved. Try again.'); }
    finally { payBusy = false; $('payOk').disabled = false; }
  });
  $('payClose').onclick = () => { if (!payBusy) $('pay').close(); };
  $('pay').addEventListener('cancel', e => { if (payBusy) e.preventDefault(); });

  async function savePayment(b, changes, files, kind) {
    const added = await upload(b.id, files, kind);
    const now = bookings.find(x => x.id === b.id) || b;
    if (added.length) changes.files = (now.files || []).concat(added);
    await store.updateBooking(b.id, changes);
    return Object.assign({}, now, changes);
  }

  function receive(b) {
    openPay({ title: 'Receive ' + rupees(J.due(b)), text: 'Remaining payment from ' + b.name + '.', ok: 'Save payment', done: 'Payment saved', legend: 'How was it paid?',
      save: a => savePayment(b, { remainingMethod: a.method }, a.files, 'remaining') });
  }
  function complete(b) {
    const owed = J.due(b);
    if (!owed) {
      const parts = [b.advance > 0 && F('advance {0} by {1}', rupees(b.advance), T(b.advanceMethod)), J.remaining(b) > 0 && F('remaining {0} by {1}', rupees(J.remaining(b)), T(b.remainingMethod))].filter(Boolean);
      openPay({ title: 'Complete this order?', text: F('{0} has paid in full: {1}.', b.name, parts.join(', ')), ok: 'Complete order', done: 'Order completed', legend: '', paidAlready: true, offer: true,
        save: a => savePayment(b, { completed: true }, a.files, 'remaining') });
      return;
    }
    openPay({ title: 'Complete this order?', text: F('{0} has {1} remaining. Add the payment details to complete the order.', b.name, rupees(owed)), ok: 'Complete order', done: 'Order completed', offer: true, legend: 'How was the remaining ' + rupees(owed) + ' paid?',
      save: a => savePayment(b, { completed: true, remainingMethod: a.method }, a.files, 'remaining') });
  }
  async function cancel(b) {
    const text = b.name + ', ' + day(J.eventDay(b), { day: 'numeric', month: 'long' }) + '. ' + T('You can undo this from the Cancelled list.');
    if (!J.paid(b)) {
      if (await ask('Cancel this booking?', text + ' ' + T('Nothing was paid.'), [{ label: 'Cancel booking', value: true, style: 'red' }, { label: 'Keep booking', value: null }])) {
        const changes = { cancelled: true, refundAmount: 0, refundMethod: '' };
        if (await patch(b.id, changes)) offerMessage(Object.assign({}, b, changes));
      }
      return;
    }
    openPay({ title: 'Cancel this booking?', text, ok: 'Cancel booking', done: 'Booking cancelled', offer: true, advance: J.paid(b), what: b.remainingMethod && J.remaining(b) > 0 ? 'payment' : 'advance', legend: 'How was the refund paid?', later: 'Not given yet',
      save: a => savePayment(b, { cancelled: true, refundAmount: a.amount, refundMethod: a.method }, a.files, 'refund') });
  }
  function giveRefund(b) {
    openPay({ title: 'Give refund ' + rupees(b.refundAmount), text: 'Refund to ' + b.name + '.', ok: 'Save refund', done: 'Refund saved', legend: 'How was the refund paid?',
      save: a => savePayment(b, { refundMethod: a.method }, a.files, 'refund') });
  }
  async function undoCancel(b) {
    const back = { cancelled: false, refundAmount: 0, refundMethod: '' };
    if (b.refundMethod) {
      // The refunded money has left, so it can no longer count as advance.
      const left = J.paid(b) - b.refundAmount;
      if (!(await ask('Make this booking active again?', rupees(b.refundAmount) + ' was already refunded, so the paid amount will change from ' + rupees(J.paid(b)) + ' to ' + rupees(left) + '.', [{ label: 'Make active', value: true, style: 'red' }, { label: 'Go back', value: null }]))) return;
      back.advance = left; back.remainingMethod = '';
      back.advanceMethod = left ? b.advanceMethod || b.remainingMethod : '';
    }
    patch(b.id, back, 'Booking is active again');
  }
  async function remove(b) {
    const ok = await ask('Delete this booking for good?', 'The record for ' + b.name + ' will be removed. This cannot be undone.', [{ label: 'Delete', value: true, style: 'red' }, { label: 'Keep it', value: null }]);
    if (ok) run(() => store.deleteBooking(b.id, (b.files || []).map(x => x.id)), 'Booking deleted');
  }

  /* ---------- Form ---------- */
  const options = (sel, list) => sel.replaceChildren(...list.map(([value, label]) => el('option', { value }, label)));
  // Hidden cartoons are offered only when the booking already has them.
  const cartoonChoices = chosen => $('costumes').replaceChildren(...J.allCartoons().filter(c => c.active || chosen.includes(c.id)).map(c => el('label', {}, el('input', { type: 'checkbox', name: 'costumes', value: c.id }), el('img', { src: c.photo, alt: '' }), el('span', {}, c.name))));

  const radio = (name, value, label) => el('label', {}, el('input', { type: 'radio', name, value }), el('span', {}, label));
  // Choices that stay the same between bookings. Built again when the language changes.
  function fixedChoices() {
    options(f.advanceMethod, [['', 'Choose']].concat(J.METHODS.map(m => [m, m])));
    options(f.remainingMethod, [['', 'Not received yet']].concat(J.METHODS.map(m => [m, 'Received by ' + m])));
    $('periods').replaceChildren(...J.PERIODS.map(p => { const x = radio('period', p.id, p.name); x.lastChild.append(el('small', {}, p.range)); return x; }));
  }
  const pad = n => String(n).padStart(2, '0');
  // Shows only the hours in the chosen part of the day.
  function hourChoices(periodId, extra) {
    const p = J.PERIODS.find(x => x.id === periodId), list = p ? p.hours.slice() : [];
    if (extra != null && !list.includes(extra)) list.push(extra);
    $('hours').replaceChildren(...list.map(h => radio('hour', String(h), (h % 12 || 12) + (h % 24 < 12 ? ' am' : ' pm'))));
    $('hours').hidden = !p; $('minutes').hidden = true;
  }
  function minuteChoices(hour, chosen) {
    // Night ends at 2:00 am, so 2 am has no later minutes.
    const list = hour === 26 ? ['00'] : ['00', '15', '30', '45'];
    if (chosen && !list.includes(chosen)) list.push(chosen);
    $('minutes').replaceChildren(...list.map(m => radio('minute', m, (hour % 12 || 12) + ':' + m)));
    $('minutes').querySelectorAll('input').forEach(x => { x.checked = x.value === (chosen || '00'); });
    $('minutes').hidden = false;
  }
  function durationChoices(extra) {
    const list = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 10, 12, 24];
    if (extra && !list.includes(extra)) list.push(extra);
    options(f.duration, [['', 'Choose']].concat(list.sort((a, b) => a - b).map(h => [String(h), h === 0.5 ? '30 minutes' : plural(h, 'hour')])));
  }
  const picked = name => { const x = form.querySelector('[name=' + name + ']:checked'); return x ? x.value : ''; };
  function setTime(t) {
    let h = t ? Number(t.slice(0, 2)) : null;
    if (h !== null && h < 5) h += 24;
    const id = h === null ? '' : h < 12 ? 'morning' : h < 18 ? 'evening' : 'night';
    form.querySelectorAll('[name=period]').forEach(x => { x.checked = x.value === id; });
    hourChoices(id, h);
    form.querySelectorAll('[name=hour]').forEach(x => { x.checked = x.value === String(h); });
    if (t) minuteChoices(h, t.slice(3)); else $('minutes').replaceChildren();
  }
  function getTime() {
    return picked('hour') ? pad(Number(picked('hour')) % 24) + ':' + (picked('minute') || '00') : '';
  }

  const num = v => (v.trim() === '' ? NaN : Number(v));

  function read() {
    const helper = f.helper.value === 'yes';
    const advance = f.advance.value.trim() === '' ? 0 : Number(f.advance.value);
    return {
      bookingDate: f.bookingDate.value, eventDate: f.eventDate.value, eventTime: getTime(), duration: num(f.duration.value),
      eventType: (f.eventType.value === ADD ? f.newType.value : f.eventType.value).trim(), place: '',
      building: f.building.value.trim(), area: f.area.value.trim(), nearby: f.nearby.value.trim(), city: f.city.value.trim(), state: f.state.value.trim(), pincode: f.pincode.value.replace(/\s/g, ''),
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
    $('proofWrap').hidden = !(b.advance > 0);
    const total = b.total || 0, adv = b.advance || 0;
    let when = '';
    if (b.eventTime) {
      const x = { eventDate: b.eventDate || J.dateKey(new Date()), eventTime: b.eventTime, duration: b.duration || 0 };
      when = time(J.startOf(x));
      if (b.duration) when = F('{0} to {1}', when, time(J.endOf(x)));
      if (b.eventDate && J.afterMidnight(b)) when += ' ' + F('(after midnight, {0})', day(J.startOf(b), { day: 'numeric', month: 'short' }));
    }
    $('timeText').textContent = when;
    ['mobile', 'otherMobile'].forEach(k => { const n = J.cleanMobile(f[k].value).length; $(k + 'Hint').textContent = T(n && !f[k].closest('.bad') ? (n === 10 ? J.mobileProblem(f[k].value) || '10 digits, correct' : n + ' of 10 digits') : ''); });
    $('sumText').textContent = F('Remaining: total {0} − advance {1}', rupees(total), rupees(adv));
    $('sumValue').textContent = rupees(total - adv);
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
    $('formError').textContent = T(n ? plural(n, 'field') + ' to fix' : '');
    const first = form.querySelector('.bad input, .bad select, .bad textarea');
    if (first) { first.focus({ preventScroll: true }); first.closest('.bad').scrollIntoView({ block: 'center' }); }
  }

  function openForm(b) {
    editing = b ? b.id : null;
    form.reset(); showErrors({});
    const types = [...new Set(J.EVENT_TYPES.concat(bookings.map(x => x.eventType)))];
    options(f.eventType, [['', 'Choose']].concat(types.map(t => [t, t]), [[ADD, 'Add new type']]));
    const v = b || { bookingDate: J.dateKey(new Date()), costumes: [], helper: false };
    durationChoices(v.duration); setTime(v.eventTime || '');
    ['bookingDate', 'eventDate', 'duration', 'eventType', 'building', 'area', 'nearby', 'city', 'state', 'pincode', 'name', 'mobile', 'otherMobile', 'total', 'advance', 'advanceMethod', 'remainingMethod'].forEach(k => { f[k].value = v[k] == null ? '' : v[k]; });
    if (b && b.place && !b.building) f.building.value = b.place;
    ['area', 'city'].forEach((k, i) => $(['areas', 'cities'][i]).replaceChildren(...[...new Set(bookings.map(x => x[k]).filter(Boolean))].map(value => el('option', { value }))));
    f.helperCharge.value = v.helper ? v.helperCharge : '';
    cartoonChoices(v.costumes);
    f.helper.value = v.helper ? 'yes' : 'no';
    form.querySelectorAll('[name=costumes]').forEach(x => { x.checked = v.costumes.includes(x.value); });
    $('formTitle').textContent = T(b ? 'Edit booking' : 'New booking');
    sync();
    savedForm = JSON.stringify(read());
    $('formDialog').showModal();
    form.querySelector('.sheet-body').scrollTop = 0;
  }

  async function closeForm() {
    if (JSON.stringify(read()) !== savedForm || f.proof.files.length) {
      const ok = await ask('Close without saving?', 'The details you entered will be lost.', [{ label: 'Close without saving', value: true, style: 'red' }, { label: 'Keep editing', value: null }]);
      if (!ok) return;
    }
    $('formDialog').close();
  }

  form.addEventListener('input', e => {
    if (e.target.name === 'period') hourChoices(e.target.value);
    if (e.target.name === 'hour') { const m = picked('minute'), h = Number(e.target.value); minuteChoices(h, h === 26 ? '00' : m); }
    const box = e.target.closest('.bad');
    if (box) {
      box.classList.remove('bad');
      box.querySelectorAll('.err').forEach(x => x.remove());
      box.querySelectorAll('[aria-invalid]').forEach(i => { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); });
      const n = form.querySelectorAll('.bad').length;
      $('formError').textContent = T(n ? plural(n, 'field') + ' to fix' : '');
    }
    sync();
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const old = bookings.find(x => x.id === editing), b = read(), errors = J.validate(Object.assign({}, old, b));
    showErrors(errors);
    if (Object.keys(errors).length) return;
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true; $('formError').textContent = T('Saving');
    let saved;
    try {
      const id = editing || store.newId();
      const added = await upload(id, b.advance > 0 ? f.proof.files : [], 'advance');
      if (added.length) b.files = ((old && old.files) || []).concat(added);
      // If the payment is removed from a completed order, the order opens again.
      if (old && old.completed && J.due(Object.assign({}, old, b)) > 0) b.completed = false;
      if (editing) { await store.updateBooking(id, b); saved = Object.assign({}, old, b); }
      else { saved = Object.assign({ id, cancelled: false, completed: false, refundAmount: 0, refundMethod: '', files: [], addedBy: me.name }, b); await store.addBooking(saved); }
    } catch (err) { $('formError').textContent = T(err.friendly ? err.message : 'Not saved. Try again.'); return; }
    finally { btn.disabled = false; }
    $('formError').textContent = '';
    $('formDialog').close();
    const now = new Date();
    if (!J.select([saved], filter, now, $('search').value, range()).length) {
      $('search').value = ''; setRange('', '');
      filter = ['today', 'upcoming', 'over', 'cancelled', 'done'].find(x => J.select([saved], x, now).length) || 'all';
      render();
    }
    if (old) toast('Booking saved'); else offerMessage(saved);
  });
  $('newBtn').onclick = () => openForm();
  $('closeForm').onclick = closeForm;
  $('formDialog').addEventListener('cancel', e => { if (e.target === $('formDialog')) { e.preventDefault(); closeForm(); } });
  $('search').addEventListener('input', render);

  /* ---------- Date filter ---------- */
  function datesChanged() { if (hasRange() && filter === 'today') filter = 'all'; render(); }
  ['dateBy', 'dateFrom', 'dateTo'].forEach(id => $(id).addEventListener('change', () => {
    // If the dates are the wrong way round, move the other one to match.
    if ($('dateFrom').value && $('dateTo').value && $('dateFrom').value > $('dateTo').value) $(id === 'dateTo' ? 'dateFrom' : 'dateTo').value = $(id === 'dateTo' ? 'dateTo' : 'dateFrom').value;
    datesChanged();
  }));
  $('weekBtn').onclick = () => { const d = new Date(); $('dateBy').value = 'eventDate'; setRange(J.dateKey(d), J.dateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 6))); datesChanged(); };
  $('monthBtn').onclick = () => { const d = new Date(); setRange(J.dateKey(new Date(d.getFullYear(), d.getMonth(), 1)), J.dateKey(new Date(d.getFullYear(), d.getMonth() + 1, 0))); datesChanged(); };
  $('clearDates').onclick = () => { setRange('', ''); render(); };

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
  /* PDF: the user picks which bookings and which dates. */
  const pdfForm = $('pdfForm'), D = pdfForm.elements;
  const kindBoxes = [...pdfForm.querySelectorAll('[name=kind]')];
  const pdfKinds = () => kindBoxes.filter(x => x.checked).map(x => x.value);
  function pdfRange(now) {
    const v = D.days.value;
    return v === 'all' ? null : v === 'range' ? { by: D.by.value, from: D.from.value, to: D.to.value } : J.lastDays(Number(v), now, D.by.value);
  }
  const pdfList = now => J.pick(bookings, pdfKinds(), now, pdfRange(now));
  function syncPdf() {
    const kinds = pdfKinds(), v = D.days.value, noDates = v === 'range' && !D.from.value && !D.to.value;
    $('pdfAll').checked = kinds.length === kindBoxes.length;
    $('pdfAll').indeterminate = kinds.length > 0 && kinds.length < kindBoxes.length;
    $('pdfByWrap').hidden = v === 'all'; $('pdfRange').hidden = v !== 'range';
    const n = pdfList(new Date()).length;
    $('pdfCount').textContent = T(!kinds.length ? 'Tick at least one kind of booking.' : noDates ? 'Choose a From or To date.' : n ? plural(n, 'booking') + ' in the PDF' : 'No bookings match. Change the choices above.');
    $('pdfOk').disabled = !n || noDates; $('pdfError').textContent = '';
  }
  // Fetched as a file, because a picture that came from another address would block the PDF.
  async function pdfLogo() {
    try { return await createImageBitmap(await (await fetch(document.querySelector('.logo').src)).blob()); }
    catch (e) { return null; }
  }
  function pdfRow(b, i, now) {
    const st = J.status(b, now), date = { day: 'numeric', month: 'short', year: 'numeric' }, left = J.remaining(b);
    const money = b.cancelled
      ? [{ text: J.paid(b) > 0 ? T(!b.refundAmount ? 'No refund' : b.refundMethod ? 'Refunded by ' + b.refundMethod : 'Refund to give') : '-' }].concat(b.refundAmount ? [{ text: rupees(b.refundAmount), bold: true }] : [])
      : [{ text: rupees(left), bold: J.due(b) > 0 }].concat(left > 0 ? [{ text: b.remainingMethod ? F('Paid, {0}', T(b.remainingMethod)) : T('Not paid'), muted: true }] : []);
    return [
      [{ text: String(i + 1), muted: true }],
      [{ text: day(J.eventDay(b), date), bold: true }, { text: time(J.startOf(b)) + ', ' + T(plural(b.duration, 'hour')) }].concat(J.afterMidnight(b) ? [{ text: F('After midnight, {0}', day(J.startOf(b), { day: 'numeric', month: 'short' })), muted: true }] : [], { text: F('Booked {0}', day(new Date(b.bookingDate + 'T00:00:00'), date)), muted: true }),
      [{ text: b.name, bold: true }, { text: phone(b.mobile) }].concat(b.otherMobile ? [{ text: phone(b.otherMobile) }] : []),
      [{ text: J.costumeNames(b, lang), bold: true }, { text: T(b.eventType) }],
      [{ text: J.addressText(b, false, lang) }],
      [{ text: rupees(b.total) }],
      [{ text: rupees(b.advance) }].concat(b.advance ? [{ text: T(b.advanceMethod), muted: true }] : []),
      money,
      [{ text: b.helper ? rupees(b.helperCharge) : '-' }],
      [{ text: T(TAGS[st]) }]
    ];
  }
  async function makePdf(list, now) {
    const t = J.totals(list), chosen = s => s.options[s.selectedIndex].textContent, r = pdfRange(now), names = kindBoxes.filter(x => x.checked).map(x => x.nextElementSibling.textContent);
    const date = v => day(new Date(v + 'T00:00:00'), { day: 'numeric', month: 'short', year: 'numeric' });
    const dates = !r ? chosen(D.days) : (r.from && r.to ? F('{0} to {1}', date(r.from), date(r.to)) : r.from ? F('From {0}', date(r.from)) : F('Up to {0}', date(r.to))) + ' (' + chosen(D.by) + ')';
    const summary = [[names.length === kindBoxes.length ? T('All bookings') : names.join(', '), dates, F('Made on {0}', day(now, { day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + time(now))].join('  |  ')];
    const money = [T(plural(list.length, 'booking'))];
    if (t.active) money.push(F('Total {0}', rupees(t.total)), F('Received {0}', rupees(t.received)), F('Still to collect {0}', rupees(t.due)));
    if (t.refunded) money.push(F('Refunded {0}', rupees(t.refunded)));
    if (t.toRefund) money.push(F('Refund still to give {0}', rupees(t.toRefund)));
    summary.push(money.join('  |  '));
    if (t.active && t.active < list.length) summary.push(T('Cancelled bookings are not counted in the total, received and to collect amounts.'));
    const column = (name, width, right) => ({ name: T(name), width, right });
    return window.JalsoPdf.table({
      title: T('Jalso Event bookings'), summary, logo: await pdfLogo(),
      columns: [column('No.', 24), column('Event', 94), column('Customer', 108), column('Cartoon', 108), column('Address', 140), column('Total', 56, true), column('Advance', 66, true), column('Remaining', 78, true), column('Helper', 50, true), column('Status', 70)],
      rows: list.map((b, i) => pdfRow(b, i, now)), pageLabel: (n, all) => F('Page {0} of {1}', n, all)
    });
  }
  pdfForm.addEventListener('input', e => {
    if (e.target === $('pdfAll')) kindBoxes.forEach(x => { x.checked = $('pdfAll').checked; });
    // A range usually means event dates; "last 7 days" usually means what was booked lately. Both can be changed.
    if (e.target === D.days) D.by.value = D.days.value === 'range' ? 'eventDate' : 'bookingDate';
    syncPdf();
  });
  ['from', 'to'].forEach(k => D[k].addEventListener('change', () => {
    // If the dates are the wrong way round, move the other one to match.
    if (D.from.value && D.to.value && D.from.value > D.to.value) D[k === 'from' ? 'to' : 'from'].value = D[k].value;
    syncPdf();
  }));
  $('pdfBtn').onclick = () => {
    pdfForm.reset();
    kindBoxes.forEach(x => { x.checked = true; });
    syncPdf(); $('pdfDialog').showModal();
  };
  $('closePdf').onclick = () => $('pdfDialog').close();
  pdfForm.addEventListener('submit', async e => {
    e.preventDefault();
    const now = new Date(), list = pdfList(now);
    if (!list.length || (D.days.value === 'range' && !D.from.value && !D.to.value)) { syncPdf(); return; }
    $('pdfOk').disabled = true; $('pdfCount').textContent = T('Making the PDF');
    try {
      download('jalso-bookings-' + stamp() + '.pdf', 'application/pdf', await makePdf(list, now));
      $('pdfDialog').close(); toast('PDF ready');
    } catch (err) { syncPdf(); $('pdfError').textContent = T('The PDF could not be made. Try again.'); console.error(err); }
    finally { $('pdfOk').disabled = false; }
  });
  $('restoreBtn').onclick = () => $('restoreFile').click();
  $('restoreFile').onchange = async e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    let list;
    try { list = JSON.parse(await file.text()).bookings; if (!Array.isArray(list)) throw new Error(); }
    catch (_) { await ask('This is not a Jalso backup', 'Choose the .json file you got from Download backup.', [{ label: 'OK', value: null, style: 'gold' }]); return; }
    const good = list.map(J.fromBackup).filter(Boolean), skipped = list.length - good.length;
    if (!good.length) { await ask('Nothing to restore', 'This backup has no usable bookings.', [{ label: 'OK', value: null, style: 'gold' }]); return; }
    const ok = await ask('Restore ' + plural(good.length, 'booking') + '?', T('Bookings already here are kept. If the same booking is in both, the backup version replaces it.') + (skipped ? ' ' + T(plural(skipped, 'damaged booking') + ' will be skipped.') : ''),
      [{ label: 'Restore', value: true, style: 'red' }, { label: 'Not now', value: null }]);
    if (ok) run(() => store.restore(good), 'Backup restored');
  };

  /* ---------- Sign in ---------- */
  const login = $('login'), L = login.elements;
  function showLogin(message) {
    const first = store.needsAdmin();
    login.reset();
    $('loginTitle').textContent = T(first ? 'Create the admin account' : 'Sign in');
    $('loginHelp').textContent = T(first ? 'The admin can log bookings and add other users.' : 'For Jalso Event staff only.');
    $('loginNameWrap').hidden = !first;
    L.password.autocomplete = first ? 'new-password' : 'current-password';
    $('loginBtn').textContent = T(first ? 'Create admin account' : 'Sign in');
    $('forgotBtn').hidden = store.mode === 'test';
    $('loginError').textContent = T(message || '');
    $('loginInfo').textContent = '';
  }
  login.addEventListener('submit', async e => {
    e.preventDefault();
    $('loginError').textContent = ''; $('loginInfo').textContent = ''; $('loginBtn').disabled = true;
    try {
      if (store.needsAdmin()) await store.createAdmin({ name: L.name.value.trim(), email: L.email.value, password: L.password.value });
      else await store.signIn(L.email.value, L.password.value);
    } catch (err) { $('loginError').textContent = T(err.friendly ? err.message : 'Could not sign in. Try again.'); }
    finally { $('loginBtn').disabled = false; }
  });
  $('forgotBtn').onclick = async () => {
    $('loginError').textContent = ''; $('loginInfo').textContent = '';
    if (!L.email.value.trim()) { $('loginError').textContent = T('Enter your email first.'); L.email.focus(); return; }
    try { await store.resetPassword(L.email.value); $('loginInfo').textContent = T('If this email has an account, a reset link is on its way. Check spam too.'); }
    catch (err) { $('loginError').textContent = T(err.message); }
  };
  $('signOutBtn').onclick = () => run(() => store.signOut());

  const showWho = () => { $('who').textContent = isAdmin() ? F('{0}, admin', me.name) : me.name; };

  function onSession(user, message) {
    stops.forEach(stop => stop()); stops = [];
    me = user;
    bookings = []; users = [];
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
    $('loading').hidden = true;
    $('app').hidden = !me; $('loginPage').hidden = !!me;
    if (!me) { $('list').replaceChildren(); $('userList').replaceChildren(); showLogin(message); return; }
    login.reset();
    filter = 'today'; $('search').value = ''; setRange('', '');
    showWho();
    $('usersBtn').hidden = $('cartoonsBtn').hidden = $('langBtn').hidden = !isAdmin(); $('dataTools').hidden = !isAdmin();
    const problem = e => { if (me) notice(e.message); };
    notice('');
    contact = J.CONTACT; $('sendTo').value = ''; renderContact();
    savedCartoons = []; J.setCartoons([]);
    stops.push(store.watchCartoons(l => { savedCartoons = l; J.setCartoons(l); renderCartoons(); renderContact(); render(); }, problem));
    stops.push(store.watchLanguage(l => { messageLang = l && l.messages === 'gu' ? 'gu' : 'en'; setLanguage(l && l.site === 'gu' ? 'gu' : 'en'); renderContact(); render(); }, problem));
    stops.push(store.watchContact(c => { contact = Object.assign({}, J.CONTACT, c); renderContact(); render(); }, problem));
    stops.push(store.watchBookings(list => { bookings = list; render(); }, problem));
    if (isAdmin()) stops.push(store.watchUsers(list => { users = list; renderUsers(); }, problem));
  }

  /* ---------- Contact ---------- */
  const contactForm = $('contactForm'), C = contactForm.elements;
  const instagram = id => el('a', { href: J.instagramLink(id), target: '_blank', rel: 'noopener noreferrer' }, '@' + id);
  function renderContact() {
    const line = (name, ...value) => [el('dt', {}, name), el('dd', {}, value)];
    $('contactList').replaceChildren(...[
      line('Name', raw(contact.name)),
      line('Contact', J.phoneList(contact.phones).map(p => el('a', { href: 'tel:+91' + p }, J.showPhone(p)))),
      contact.email ? line('Email', el('a', { href: 'mailto:' + contact.email }, raw(contact.email))) : isAdmin() ? line('Email', 'Not added yet') : [],
      line('Menu', raw(contact.menu || J.cartoonList(lang))),
      contact.instagram ? line('Instagram', instagram(contact.instagram)) : []
    ].flat());
    $('editContact').hidden = !isAdmin();
    syncSend();
  }
  function syncSend() {
    $('sendError').textContent = '';
    $('sendContact').href = J.sendLink(J.cleanMobile($('sendTo').value), J.contactText(contact, messageLang));
  }
  $('sendTo').addEventListener('input', syncSend);
  $('sendContact').addEventListener('click', e => {
    const problem = $('sendTo').value.trim() && J.mobileProblem($('sendTo').value);
    if (problem) { e.preventDefault(); $('sendError').textContent = T(problem); $('sendTo').focus(); }
  });
  $('editContact').onclick = () => { ['name', 'phones', 'email', 'menu', 'instagram'].forEach(k => { C[k].value = contact[k] || ''; }); $('contactError').textContent = ''; $('contactDialog').showModal(); };
  $('closeContact').onclick = () => $('contactDialog').close();
  contactForm.addEventListener('submit', async e => {
    e.preventDefault();
    const { value, error } = J.checkContact({ name: C.name.value, phones: C.phones.value, email: C.email.value, menu: C.menu.value, instagram: C.instagram.value });
    $('contactError').textContent = T(error);
    if (error) return;
    const btn = contactForm.querySelector('[type=submit]');
    btn.disabled = true;
    try { await store.saveContact(value); $('contactDialog').close(); toast('Details saved'); }
    catch (err) { $('contactError').textContent = T(err.friendly ? err.message : 'Not saved. Try again.'); }
    finally { btn.disabled = false; }
  });

  /* ---------- Cartoons ---------- */
  const cartoonForm = $('cartoonForm'), K = cartoonForm.elements;
  let cartoonEdit = null, cartoonPhoto = '', savedCartoons = [], photoTurn = 0;
  // Same 4:5 shape as the other photos. Tall pictures keep the top, where the face is.
  const cropPhoto = file => withImage(file, img => {
    const w = 360, h = 450, scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const c = el('canvas', { width: w, height: h }), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
    x.drawImage(img, (w - img.naturalWidth * scale) / 2, (h - img.naturalHeight * scale) * 0.15, img.naturalWidth * scale, img.naturalHeight * scale);
    return c.toDataURL('image/jpeg', 0.82);
  });
  function editCartoon(c) {
    cartoonForm.reset(); cartoonEdit = c || null; cartoonPhoto = ''; photoTurn++;
    $('cartoonFormTitle').textContent = T(c ? 'Edit ' + c.name : 'Add a cartoon');
    $('cartoonOk').textContent = T(c ? 'Save cartoon' : 'Add cartoon'); $('cartoonStop').hidden = !c; $('cartoonError').textContent = '';
    K.name.value = c ? c.name : '';
    $('cartoonPreview').hidden = !c; if (c) $('cartoonPreview').src = c.photo;
  }
  function renderCartoons() {
    $('cartoonList').replaceChildren(...J.allCartoons().map(c => el('li', { className: c.active ? '' : 'off' },
      el('img', { src: c.photo, alt: '' }), el('div', {}, el('strong', {}, c.name), !c.active && el('span', { className: 'muted' }, 'Hidden from new bookings and the menu')),
      el('button', { type: 'button', className: 'btn plain', onclick: () => { editCartoon(c); $('cartoonsDialog').querySelector('.sheet-body').scrollTop = 0; K.name.focus({ preventScroll: true }); } }, 'Edit'),
      el('button', { type: 'button', className: 'btn plain', onclick: () => saveCartoon(c, { active: !c.active }, c.active ? c.name + ' hidden' : c.name + ' is back') }, c.active ? 'Hide' : 'Show'))));
  }
  async function saveCartoon(c, changes, done) {
    const old = savedCartoons.find(x => x.id === c.id) || {};
    try {
      await store.saveCartoon(Object.assign({ id: c.id, name: c.name, photo: old.photo || '', active: c.active, added: old.added || Date.now() }, changes));
      toast(done); return true;
    } catch (err) { $('cartoonError').textContent = T(err.friendly ? err.message : 'Not saved. Try again.'); $('cartoonError').scrollIntoView({ block: 'center' }); return false; }
  }
  K.photo.addEventListener('change', async () => {
    const file = K.photo.files[0], turn = ++photoTurn;
    $('cartoonError').textContent = ''; cartoonPhoto = '';
    if (!file) return;
    try { const data = await cropPhoto(file); if (turn !== photoTurn) return; cartoonPhoto = data; $('cartoonPreview').src = data; $('cartoonPreview').hidden = false; }
    catch (err) { if (turn === photoTurn) { K.photo.value = ''; $('cartoonError').textContent = T(err.message); } }
  });
  cartoonForm.addEventListener('submit', async e => {
    e.preventDefault();
    const name = K.name.value.trim(), c = cartoonEdit;
    const bad = !name ? 'Enter the cartoon name.' : J.allCartoons().some(x => x.name.toLowerCase() === name.toLowerCase() && (!c || x.id !== c.id)) ? 'There is already a cartoon called ' + name + '.'
      : !c && !cartoonPhoto ? 'Choose a photo.' : '';
    $('cartoonError').textContent = T(bad);
    if (bad) return;
    $('cartoonOk').disabled = true;
    const ok = await saveCartoon(c || { id: 'c-' + store.newId(), name, active: true }, Object.assign({ name }, cartoonPhoto ? { photo: cartoonPhoto } : {}), c ? 'Cartoon saved' : name + ' added');
    $('cartoonOk').disabled = false;
    if (ok) editCartoon(null);
  });
  $('cartoonStop').onclick = () => editCartoon(null);
  $('cartoonsBtn').onclick = () => { editCartoon(null); renderCartoons(); $('cartoonsDialog').showModal(); };
  $('closeCartoons').onclick = () => $('cartoonsDialog').close();

  /* ---------- Users ---------- */
  const userForm = $('userForm'), U = userForm.elements;
  function renderUsers() {
    $('userList').replaceChildren(...users.slice().sort((a, b) => a.name.localeCompare(b.name)).map(u => el('li', { className: u.active ? '' : 'off' },
      el('div', {}, el('strong', {}, raw(u.name)), el('span', {}, raw(u.email)), el('span', { className: 'muted' }, !u.active ? 'No access' : u.role === 'admin' ? 'Admin' : 'Staff')),
      u.id === me.id ? el('span', { className: 'muted' }, 'You') : el('button', { type: 'button', className: 'btn plain', onclick: () => toggleUser(u) }, u.active ? 'Remove access' : 'Give access'))));
  }
  async function toggleUser(u) {
    if (u.active && !(await ask('Remove access for ' + u.name + '?', 'They will not be able to sign in or see bookings. Bookings they added stay.', [{ label: 'Remove access', value: true, style: 'red' }, { label: 'Keep access', value: null }]))) return;
    try { await store.setUserActive(u.id, !u.active); toast(u.active ? 'Access removed' : 'Access given'); } catch (e) { $('userError').textContent = T(e.message); }
  }
  $('usersBtn').onclick = () => { userForm.reset(); $('userError').textContent = ''; $('usersDialog').showModal(); };
  $('closeUsers').onclick = () => $('usersDialog').close();
  userForm.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = userForm.querySelector('[type=submit]'), name = U.name.value.trim();
    $('userError').textContent = ''; btn.disabled = true;
    try { await store.addUser({ name, email: U.email.value, password: U.password.value, role: U.role.value }); userForm.reset(); toast(name + ' can now sign in'); }
    catch (err) { $('userError').textContent = T(err.friendly ? err.message : 'The user was not added. Try again.'); }
    finally { btn.disabled = false; }
  });

  /* ---------- Language ---------- */
  // Remembers the English of everything written in index.html, so it can switch both ways.
  const pageText = [], pageAttrs = [];
  (function collect() {
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) { const n = walk.currentNode, t = n.nodeValue.trim(); if (t && !n.parentElement.closest('script, span[lang]')) pageText.push([n, t, n.nodeValue]); }
    document.querySelectorAll('[placeholder], [aria-label], [alt]').forEach(n => ['placeholder', 'aria-label', 'alt'].forEach(a => { if (n.getAttribute(a)) pageAttrs.push([n, a, n.getAttribute(a)]); }));
  })();
  function showLanguage() {
    document.documentElement.lang = lang;
    document.title = T('Jalso Event bookings');
    pageText.forEach(([n, t, full]) => { n.nodeValue = full.replace(t, () => T(t)); });
    pageAttrs.forEach(([n, a, t]) => n.setAttribute(a, T(t)));
    $('loginInsta').textContent = T('@' + J.CONTACT.instagram + ' on Instagram');
    $('filters').replaceChildren();
    fixedChoices();
    if (me) { showWho(); render(); renderContact(); renderCartoons(); renderUsers(); }
  }
  function setLanguage(l) {
    // Never redraw a form while someone is filling it in; change when it closes.
    if ($('formDialog').open || $('pay').open || $('cartoonsDialog').open) { nextLang = l; return; }
    nextLang = null;
    if (l === lang) return;
    lang = l;
    try { localStorage.setItem(LANG_KEY, l); } catch (e) { /* asked again next time */ }
    showLanguage();
  }
  ['formDialog', 'pay', 'cartoonsDialog'].forEach(id => $(id).addEventListener('close', () => { if (nextLang) setLanguage(nextLang); }));
  const langForm = $('langForm');
  $('langBtn').onclick = () => { langForm.elements.site.value = lang; langForm.elements.messages.value = messageLang; $('langError').textContent = ''; $('langDialog').showModal(); };
  $('closeLang').onclick = () => $('langDialog').close();
  langForm.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = langForm.querySelector('[type=submit]');
    btn.disabled = true;
    try { await store.saveLanguage({ site: langForm.elements.site.value, messages: langForm.elements.messages.value }); $('langDialog').close(); toast('Language saved'); }
    catch (err) { $('langError').textContent = T(err.friendly ? err.message : 'Not saved. Try again.'); }
    finally { btn.disabled = false; }
  });
  showLanguage();

  /* ---------- Start ---------- */
  $('loginInsta').href = J.instagramLink(J.CONTACT.instagram); 
  $('testBar').hidden = store.mode !== 'test';
  store.start(onSession).catch(e => { $('loading').textContent = T(e.friendly ? e.message : 'The site could not start. Reload the page.'); });
  // Keep "today" and event status correct while the page stays open.
  setInterval(() => { if (!document.querySelector('dialog[open]')) render(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
})();
