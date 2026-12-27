/* Booking rules: dates, money, filters, validation. No page code here, so Node can test it. */
(function (root) {
  'use strict';

  // To add a costume: put its photo in images/ and add a line here.
  const COSTUMES = [
    { id: 'gorilla', name: 'Gorilla' },
    { id: 'panda', name: 'Panda' },
    { id: 'blue-fox', name: 'Blue fox' },
    { id: 'pink-cat', name: 'Pink cat' },
    { id: 'red-rabbit', name: 'Red rabbit' },
    { id: 'dangerous-gorilla', name: 'Dangerous gorilla' },
    { id: 'horned-monster', name: 'Horned monster' }
  ];
  const EVENT_TYPES = ['Birthday', 'Wedding', 'Baby shower', 'Shop opening'];
  const METHODS = ['Cash', 'UPI', 'Bank transfer'];

  const pad = n => String(n).padStart(2, '0');
  const dateKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const startOf = b => new Date(b.eventDate + 'T' + b.eventTime + ':00');
  const endOf = b => new Date(startOf(b).getTime() + b.duration * 3600000);

  const bill = b => b.total + (b.helper ? b.helperCharge : 0);
  const remaining = b => bill(b) - b.advance;
  // What is still to be collected: nothing once received, or if the order is cancelled.
  const due = b => (b.cancelled || b.remainingMethod ? 0 : Math.max(0, remaining(b)));

  function status(b, now) {
    if (b.cancelled) return 'cancelled';
    if (now < startOf(b)) return 'upcoming';
    if (now < endOf(b)) return 'live';
    return due(b) > 0 ? 'event-done' : 'order-done';
  }

  const FILTERS = [
    { id: 'today', name: 'Today', test: (b, now) => !b.cancelled && (b.eventDate === dateKey(now) || status(b, now) === 'live') },
    { id: 'upcoming', name: 'Upcoming', test: (b, now) => status(b, now) === 'upcoming' },
    { id: 'due', name: 'Remaining payment', test: b => due(b) > 0 },
    { id: 'event-done', name: 'Completed events', test: (b, now) => /-done$/.test(status(b, now)) },
    { id: 'order-done', name: 'Completed orders', test: (b, now) => status(b, now) === 'order-done' },
    { id: 'cancelled', name: 'Cancelled', test: b => b.cancelled },
    { id: 'all', name: 'All', test: () => true }
  ];
  const OLDEST_FIRST = ['today', 'upcoming', 'due'];

  function select(list, filterId, now, query) {
    const f = FILTERS.find(x => x.id === filterId);
    const words = (query || '').toLowerCase().split(/\s+/).filter(Boolean);
    const dir = OLDEST_FIRST.includes(filterId) ? 1 : -1;
    return list.filter(b => {
      if (!f.test(b, now)) return false;
      const text = [b.name, b.mobile, b.otherMobile, b.place, b.eventType, costumeNames(b)].join(' ').toLowerCase();
      return words.every(w => text.includes(w));
    }).sort((a, b) => dir * (startOf(a) - startOf(b)));
  }

  const costumeNames = b => b.costumes.map(id => (COSTUMES.find(c => c.id === id) || { name: id }).name).join(', ');

  // "+91 98765-43210", "098765 43210" and "9876543210" all become 9876543210.
  function cleanMobile(v) {
    const d = String(v || '').replace(/\D/g, '');
    if (d.length === 12 && d.startsWith('91')) return d.slice(2);
    if (d.length === 11 && d.startsWith('0')) return d.slice(1);
    return d;
  }

  const isDate = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(new Date(v + 'T00:00:00')) && dateKey(new Date(v + 'T00:00:00')) === v;
  const isMoney = n => Number.isFinite(n) && n >= 0;

  // Returns { field: message } for everything that needs fixing.
  function validate(b) {
    const e = {};
    if (!isDate(b.bookingDate)) e.bookingDate = 'Choose the booking date.';
    if (!isDate(b.eventDate)) e.eventDate = 'Choose the event date.';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.eventTime || '')) e.eventTime = 'Choose the event time.';
    if (!(b.duration > 0 && b.duration <= 72)) e.duration = 'Enter the hours, for example 2 or 2.5.';
    if (!b.eventType) e.eventType = 'Choose or add an event type.';
    if (!b.place) e.place = 'Enter the event address.';
    if (!Array.isArray(b.costumes) || !b.costumes.length) e.costumes = 'Choose at least one cartoon.';
    if (!b.name) e.name = 'Enter the customer name.';
    if (!/^[6-9]\d{9}$/.test(b.mobile || '')) e.mobile = 'Enter a 10-digit mobile number.';
    if (b.otherMobile && !/^[6-9]\d{9}$/.test(b.otherMobile)) e.otherMobile = 'Enter a 10-digit mobile number, or leave it empty.';
    if (!isMoney(b.total) || b.total === 0) e.total = 'Enter the total amount.';
    if (b.helper && !isMoney(b.helperCharge)) e.helperCharge = 'Enter the helper charge, or 0 if it is free.';
    if (!isMoney(b.advance)) e.advance = 'Enter the advance, or 0 if none was paid.';
    else if (!e.total && !e.helperCharge && b.advance > bill(b)) e.advance = 'The advance is more than the full bill.';
    if (b.advance > 0 && !METHODS.includes(b.advanceMethod)) e.advanceMethod = 'Choose how the advance was paid.';
    return e;
  }

  // Rebuilds a booking from a backup file, keeping only known fields. Returns null if it is unusable.
  function fromBackup(r) {
    if (!r || typeof r !== 'object' || !r.id) return null;
    const s = v => (typeof v === 'string' ? v : '');
    const b = {
      id: String(r.id), bookingDate: s(r.bookingDate), eventDate: s(r.eventDate), eventTime: s(r.eventTime),
      duration: r.duration, eventType: s(r.eventType), place: s(r.place),
      costumes: Array.isArray(r.costumes) ? r.costumes.filter(x => typeof x === 'string') : [],
      name: s(r.name), mobile: s(r.mobile), otherMobile: s(r.otherMobile), total: r.total,
      helper: r.helper === true, helperCharge: r.helper === true ? r.helperCharge : 0, advance: r.advance,
      advanceMethod: s(r.advanceMethod), remainingMethod: METHODS.includes(r.remainingMethod) ? r.remainingMethod : '',
      cancelled: r.cancelled === true, addedBy: s(r.addedBy)
    };
    return Object.keys(validate(b)).length ? null : b;
  }

  function toCSV(list, now) {
    const label = { upcoming: 'Upcoming', live: 'Happening now', 'event-done': 'Event completed', 'order-done': 'Order completed', cancelled: 'Cancelled' };
    const rows = [['Booking date', 'Event date', 'Event time', 'Duration (hours)', 'Event type', 'Cartoon', 'Address', 'Customer', 'Mobile', 'Other mobile',
      'Total amount', 'Helper', 'Helper charge', 'Advance', 'Advance paid by', 'Remaining', 'Remaining paid by', 'Still to collect', 'Status', 'Added by']];
    list.forEach(b => rows.push([b.bookingDate, b.eventDate, b.eventTime, b.duration, b.eventType, costumeNames(b), b.place, b.name, b.mobile, b.otherMobile,
      b.total, b.helper ? 'Yes' : 'No', b.helper ? b.helperCharge : 0, b.advance, b.advanceMethod, remaining(b), b.remainingMethod, due(b), label[status(b, now)], b.addedBy || '']));
    const cell = v => {
      let t = String(v);
      if (typeof v === 'string' && /^[=+\-@\t\r]/.test(t)) t = "'" + t; // stop Excel running text as a formula
      return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
    };
    return '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n');
  }

  const api = { COSTUMES, EVENT_TYPES, METHODS, FILTERS, dateKey, startOf, endOf, bill, remaining, due, status, select, costumeNames, cleanMobile, validate, fromBackup, toCSV };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Jalso = api;
})(this);
