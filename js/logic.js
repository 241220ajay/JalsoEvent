/* Booking rules: dates, money, filters, validation. No page code here, so Node can test it. */
(function (root) {
  'use strict';
  const I18N = typeof module !== 'undefined' && module.exports ? require('./i18n.js') : root.JalsoI18n;

  // The starting list. An admin adds, renames, hides and changes photos on the site itself.
  const COSTUMES = [
    { id: 'gorilla', name: 'Gorilla' },
    { id: 'panda', name: 'Panda' },
    { id: 'blue-fox', name: 'Blue fox' },
    { id: 'pink-cat', name: 'Pink cat' },
    { id: 'red-rabbit', name: 'Red rabbit' },
    { id: 'dangerous-gorilla', name: 'Dangerous gorilla' },
    { id: 'horned-monster', name: 'Horned monster' }
  ];
  let cartoons = [];
  // Puts the admin's saved changes on top of the starting list.
  function setCartoons(saved) {
    const m = new Map(COSTUMES.map(c => [c.id, { id: c.id, name: c.name, photo: 'images/' + c.id + '.webp', active: true }]));
    (saved || []).slice().sort((a, b) => (a.added || 0) - (b.added || 0)).forEach(c => {
      if (!c || typeof c.id !== 'string' || typeof c.name !== 'string') return;
      const photo = /^data:image\/jpeg;base64,/.test(c.photo) ? c.photo : (m.get(c.id) || { photo: '' }).photo;
      m.set(c.id, { id: c.id, name: c.name, photo, active: c.active !== false });
    });
    cartoons = [...m.values()];
  }
  setCartoons([]);
  const allCartoons = () => cartoons;
  const findCartoon = id => cartoons.find(c => c.id === id);

  const EVENT_TYPES = ['Birthday', 'Wedding', 'Baby shower', 'Shop opening'];
  // Shown until an admin saves other details on the site.
  const CONTACT = { name: 'Hardik Vora', phones: '8347131966', email: '', menu: '', instagram: 'jalsoevent' };
  const METHODS = ['Cash', 'UPI', 'Bank transfer'];

  const pad = n => String(n).padStart(2, '0');
  const dateKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  // hours are on the 24-hour clock; 24, 25 and 26 are 12, 1 and 2 am of the same night.
  const PERIODS = [
    { id: 'morning', name: 'Morning', range: '5 am to 12 pm', hours: [5, 6, 7, 8, 9, 10, 11] },
    { id: 'evening', name: 'Evening', range: '12 pm to 6 pm', hours: [12, 13, 14, 15, 16, 17] },
    { id: 'night', name: 'Night', range: '6 pm to 2 am', hours: [18, 19, 20, 21, 22, 23, 24, 25, 26] }
  ];
  const eventDay = b => new Date(b.eventDate + 'T00:00:00');
  // A time before 5 am belongs to the night of the event date, so it falls on the next calendar day.
  const afterMidnight = b => b.eventTime < '05:00';
  const periodOf = b => (afterMidnight(b) || b.eventTime >= '18:00' ? 'Night' : b.eventTime < '12:00' ? 'Morning' : 'Evening');
  function startOf(b) {
    const d = new Date(b.eventDate + 'T' + b.eventTime + ':00');
    if (afterMidnight(b)) d.setDate(d.getDate() + 1);
    return d;
  }
  const endOf = b => new Date(startOf(b).getTime() + b.duration * 3600000);

  // The helper charge is only recorded. It is not part of the total or the remaining amount.
  const remaining = b => b.total - b.advance;
  // What the customer has handed over so far. This is the most that can be refunded.
  const paid = b => (b.remainingMethod ? b.total : b.advance);
  // What is still to be collected: nothing once received, or if the order is cancelled.
  const due = b => (b.cancelled || b.remainingMethod ? 0 : Math.max(0, remaining(b)));

  // Nothing completes by itself: a finished event waits in 'over' until someone completes it.
  function status(b, now) {
    if (b.cancelled) return 'cancelled';
    if (b.completed) return 'done';
    if (now < startOf(b)) return 'upcoming';
    if (now < endOf(b)) return 'live';
    return 'over';
  }

  const FILTERS = [
    { id: 'today', name: 'Today', test: (b, now) => !b.cancelled && (b.eventDate === dateKey(now) || dateKey(startOf(b)) === dateKey(now) || status(b, now) === 'live') },
    { id: 'upcoming', name: 'Upcoming', test: (b, now) => status(b, now) === 'upcoming' },
    { id: 'over', name: 'To complete', test: (b, now) => status(b, now) === 'over' },
    { id: 'due', name: 'Remaining payment', test: b => due(b) > 0 },
    { id: 'done', name: 'Completed', test: (b, now) => status(b, now) === 'done' },
    { id: 'cancelled', name: 'Cancelled', test: b => b.cancelled },
    { id: 'all', name: 'All', test: () => true }
  ];
  const OLDEST_FIRST = ['today', 'upcoming', 'over', 'due'];

  // range: { by: 'eventDate' or 'bookingDate', from, to }. Empty ends are open.
  const inRange = (b, r) => !r || ((!r.from || b[r.by] >= r.from) && (!r.to || b[r.by] <= r.to));

  function select(list, filterId, now, query, range) {
    const f = FILTERS.find(x => x.id === filterId);
    const words = (query || '').toLowerCase().split(/\s+/).filter(Boolean);
    const dir = OLDEST_FIRST.includes(filterId) ? 1 : -1;
    return list.filter(b => {
      if (!f.test(b, now) || !inRange(b, range)) return false;
      const text = [b.name, b.mobile, b.otherMobile, addressText(b), b.eventType, I18N.tr('gu', b.eventType), costumeNames(b), costumeNames(b, 'gu')].join(' ').toLowerCase();
      return words.every(w => text.includes(w));
    }).sort((a, b) => dir * (startOf(a) - startOf(b)));
  }

  const ADDRESS = ['building', 'area', 'nearby', 'city', 'state', 'pincode'];
  // Bookings made before the address was split keep it in one field called place.
  function addressText(b, forMap, lang) {
    const near = b.nearby && !forMap ? (/^(near|opp|behind|beside|next)/i.test(b.nearby) ? b.nearby : I18N.fill(lang, 'near {0}', b.nearby)) : '';
    const last = [b.state, b.pincode].filter(Boolean).join(' ');
    return [b.building, b.area, near, b.city, last].filter(Boolean).join(', ') || b.place || '';
  }

  const costumeNames = (b, lang) => b.costumes.map(id => I18N.tr(lang, (findCartoon(id) || { name: id }).name)).join(', ');

  // "+91 98765-43210", "098765 43210" and "9876543210" all become 9876543210.
  function cleanMobile(v) {
    const d = String(v || '').replace(/\D/g, '');
    if (d.length === 12 && d.startsWith('91')) return d.slice(2);
    if (d.length === 11 && d.startsWith('0')) return d.slice(1);
    return d;
  }

  // Returns what is wrong with a mobile number, or '' if it is fine.
  function mobileProblem(v) {
    const d = cleanMobile(v);
    if (d.length !== 10) return 'Mobile number must be 10 digits. This has ' + d.length + '.';
    return /^[6-9]/.test(d) ? '' : 'Mobile number must start with 6, 7, 8 or 9.';
  }

  const isDate = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(new Date(v + 'T00:00:00')) && dateKey(new Date(v + 'T00:00:00')) === v;
  const isMoney = n => Number.isFinite(n) && n >= 0;

  // Returns { field: message } for everything that needs fixing.
  function validate(b) {
    const e = {};
    if (!isDate(b.bookingDate)) e.bookingDate = 'Choose the booking date.';
    if (!isDate(b.eventDate)) e.eventDate = 'Choose the event date.';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.eventTime || '')) e.eventTime = 'Choose the event time.';
    if (!(b.duration > 0 && b.duration <= 72)) e.duration = 'Choose the duration.';
    if (!b.eventType) e.eventType = 'Choose or add an event type.';
    if (!b.place) {
      if (!b.building) e.building = 'Enter the building or apartment number.';
      if (!b.area) e.area = 'Enter the area.';
      if (!b.city) e.city = 'Enter the city.';
    }
    if (b.pincode && !/^[1-9]\d{5}$/.test(b.pincode)) e.pincode = 'Pincode must be 6 digits, or leave it empty.';
    if (!Array.isArray(b.costumes) || !b.costumes.length) e.costumes = 'Choose at least one cartoon.';
    if (!b.name) e.name = 'Enter the customer name.';
    if (mobileProblem(b.mobile)) e.mobile = mobileProblem(b.mobile);
    if (b.otherMobile && mobileProblem(b.otherMobile)) e.otherMobile = mobileProblem(b.otherMobile);
    if (!isMoney(b.total) || b.total === 0) e.total = 'Enter the total amount.';
    if (b.helper && !isMoney(b.helperCharge)) e.helperCharge = 'Enter the helper charge, or 0 if it is free.';
    if (!isMoney(b.advance)) e.advance = 'Enter the advance, or 0 if none was paid.';
    else if (!e.total && b.advance > b.total) e.advance = 'The advance is more than the total amount.';
    if (!e.advance && b.cancelled && b.refundAmount > paid(b)) e.advance = 'The refund is more than the customer paid.';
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
      building: s(r.building), area: s(r.area), nearby: s(r.nearby), city: s(r.city), state: s(r.state), pincode: s(r.pincode),
      costumes: Array.isArray(r.costumes) ? r.costumes.filter(x => typeof x === 'string') : [],
      name: s(r.name), mobile: s(r.mobile), otherMobile: s(r.otherMobile), total: r.total,
      helper: r.helper === true, helperCharge: r.helper === true ? r.helperCharge : 0, advance: r.advance,
      advanceMethod: s(r.advanceMethod), remainingMethod: METHODS.includes(r.remainingMethod) ? r.remainingMethod : '',
      cancelled: r.cancelled === true, completed: r.completed === true && r.cancelled !== true,
      refundAmount: isMoney(r.refundAmount) ? r.refundAmount : 0, refundMethod: METHODS.includes(r.refundMethod) ? r.refundMethod : '',
      files: (Array.isArray(r.files) ? r.files : []).filter(x => x && typeof x.id === 'string').map(x => ({ id: x.id, name: s(x.name), type: s(x.type), kind: s(x.kind) })),
      addedBy: s(r.addedBy)
    };
    if (due(b) > 0) b.completed = false; // an order is complete only when its payment is recorded
    return Object.keys(validate(b)).length ? null : b;
  }

  /* ---------- Contact details ---------- */
  const phoneList = v => String(v || '').split(/[,\n;/]+/).map(x => x.trim()).filter(Boolean).map(cleanMobile);
  const showPhone = m => m.slice(0, 5) + ' ' + m.slice(5);
  // Accepts a profile link, @name or name, and drops tracking codes from links.
  const cleanInstagram = v => String(v || '').trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
  const instagramLink = id => 'https://www.instagram.com/' + id;
  const cartoonList = lang => cartoons.filter(c => c.active).map(c => I18N.tr(lang, c.name)).join(', ');

  function checkContact(c) {
    const phones = phoneList(c.phones);
    const value = { name: c.name.trim(), phones: phones.join(', '), email: c.email.trim(), menu: c.menu.trim(), instagram: cleanInstagram(c.instagram) };
    const wrong = phones.map(mobileProblem).find(Boolean);
    const error = !value.name ? 'Enter the contact name.' : !phones.length ? 'Enter a contact number.' : wrong ? wrong
      : value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email) ? 'Enter a full email address, or leave it empty.'
      : value.instagram && !/^[A-Za-z0-9._]{1,30}$/.test(value.instagram) ? 'Enter the Instagram ID, for example jalsoevent.' : '';
    return { value, error };
  }
  const WORDS = {
    en: { brand: 'Jalso Event, Surat', contact: 'Contact', email: 'Email', insta: 'Instagram', menu: 'Menu', cartoons: 'Our cartoons', event: 'Event', date: 'Date', time: 'Time', duration: 'Duration', cartoon: 'Cartoon', place: 'Place' },
    gu: { brand: 'જલસો ઈવેન્ટ, સુરત', contact: 'સંપર્ક', email: 'ઈમેલ', insta: 'ઇન્સ્ટાગ્રામ', menu: 'મેનુ', cartoons: 'અમારા કાર્ટૂન', event: 'ઈવેન્ટ', date: 'તારીખ', time: 'સમય', duration: 'કેટલા કલાક', cartoon: 'કાર્ટૂન', place: 'સ્થળ' }
  };
  const words = lang => WORDS[lang] || WORDS.en;
  function contactLines(c, lang) {
    const w = words(lang);
    return ['📞 ' + w.contact + ': ' + c.name + ', ' + phoneList(c.phones).map(showPhone).join(', '), c.email && '📧 ' + w.email + ': ' + c.email, c.instagram && '📸 ' + w.insta + ': ' + instagramLink(c.instagram)].filter(Boolean);
  }
  function contactText(c, lang) {
    const w = words(lang);
    return ['*' + w.brand + '*', ''].concat(contactLines(c, lang), '', c.menu ? '*' + w.menu + '*\n' + c.menu : '*' + w.cartoons + '*\n' + cartoonList(lang)).join('\n');
  }
  // Without a number, WhatsApp asks who to send it to.
  const sendLink = (mobile, text) => 'https://wa.me/' + (mobile ? '91' + mobile : '') + '?text=' + encodeURIComponent(text);

  /* ---------- Messages to the customer ---------- */
  // Three kinds: a confirmation, a thank you after completion, and a cancellation.
  // The helper charge is left out of all of them because it is not in the total.
  const messageKind = b => (b.cancelled ? 'cancelled' : b.completed ? 'thanks' : 'confirm');

  function whatsappText(b, contact, lang) {
    const c = contact || CONTACT, kind = messageKind(b), w = words(lang), gu = lang === 'gu';
    const rs = n => '₹' + n.toLocaleString('en-IN');
    const tr = x => I18N.tr(lang, x), say = (key, ...args) => I18N.fill(lang, key, ...args);
    const locale = gu ? 'gu-IN' : 'en-IN';
    const s = startOf(b), left = remaining(b);
    const date = eventDay(b).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const clock = s.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
    const midnight = afterMidnight(b) ? ', ' + (gu ? 'મધરાત પછી, ' : 'after midnight, ') + s.toLocaleDateString(locale, { day: 'numeric', month: 'long' }) : '';
    const what = ['🎈 ' + w.event + ': ' + tr(b.eventType), '📅 ' + w.date + ': ' + date, '⏰ ' + w.time + ': ' + clock + ' (' + tr(periodOf(b)) + midnight + ')'];
    const cartoon = '🧸 ' + w.cartoon + ': ' + costumeNames(b, lang);
    if (gu) return gujaratiText();

    function gujaratiText() {
      const by = m => ' (' + tr(m) + ')';
      if (kind === 'thanks') {
        return ['🎉 *ખૂબ ખૂબ આભાર, ' + b.name + '!* 🎉', '*' + w.brand + '*', '',
          'તમારા પ્રસંગ (' + tr(b.eventType) + ', ' + date + ') માટે અમને પસંદ કરવા બદલ દિલથી આભાર. તમારી ખુશીમાં સામેલ થઈને અમને ખૂબ આનંદ થયો. આશા છે કે તમને અને તમારા મહેમાનોને ખૂબ મજા આવી હશે.', '',
          cartoon, '✅ પૂરી ચુકવણી મળી ગઈ: ' + rs(b.total), '',
          '*હવે પછીના પ્રસંગનું આયોજન છે?*', 'ફરી તમારી સાથે ઉજવણી કરવાનું અમને ગમશે. અમારી વિગતો સેવ કરી લો અને તમારા પરિવાર તથા મિત્રોને પણ મોકલો.', ''
        ].concat(contactLines(c, lang), '', 'આભાર સહ,', c.name + ' અને જલસો ઈવેન્ટ ટીમ 🙏').join('\n');
      }
      if (kind === 'cancelled') {
        const got = paid(b);
        return ['❌ *બુકિંગ રદ થયું છે*', '*' + w.brand + '*', '', 'નમસ્તે ' + b.name + ', તમારું નીચેનું બુકિંગ રદ થયું છે.', ''].concat(what, cartoon, '',
          got > 0 ? ['💰 તમે ચૂકવેલી રકમ: ' + rs(got), !b.refundAmount ? 'રિફંડ: રિફંડ નથી' : b.refundMethod ? '*રિફંડ ચૂકવ્યું: ' + rs(b.refundAmount) + '*' + by(b.refundMethod) : '*તમને આપવાનું બાકી રિફંડ: ' + rs(b.refundAmount) + '*', ''] : [],
          'જો આ ભૂલથી થયું હોય, અથવા તમે બીજી તારીખ બુક કરવા માંગતા હો, તો અમારો સંપર્ક કરો.', '', contactLines(c, lang), '', 'ફરી ક્યારેક તમારી સાથે ઉજવણી કરવાની આશા રાખીએ છીએ.').join('\n');
      }
      return ['✅ *બુકિંગ કન્ફર્મ થયું છે*', '*' + w.brand + '*', '', 'નમસ્તે ' + b.name + ', અમારી સાથે બુકિંગ કરવા બદલ આભાર. આ સંદેશ તમારા બુકિંગનું કન્ફર્મેશન છે.', ''].concat(what,
        '⏳ ' + w.duration + ': ' + (b.duration === 1 ? say('1 hour') : say('{0} hours', b.duration)), cartoon, '📍 ' + w.place + ': ' + addressText(b, false, lang), '',
        '💰 કુલ રકમ: ' + rs(b.total), 'એડવાન્સ મળ્યું: ' + rs(b.advance) + (b.advance ? by(b.advanceMethod) : ''),
        left > 0 && b.remainingMethod ? 'બાકીની રકમ મળી ગઈ: ' + rs(left) + by(b.remainingMethod) : '*બાકી રકમ: ' + rs(left) + '*', '',
        'કૃપા કરીને આ વિગતો તપાસી લો. કોઈ ફેરફાર હોય તો અમારો સંપર્ક કરો.', '', contactLines(c, lang), '', 'તમારી સાથે ઉજવણી કરવા અમે ઉત્સુક છીએ! 🎉').join('\n');
    }

    if (kind === 'thanks') {
      const type = EVENT_TYPES.includes(b.eventType) ? b.eventType.toLowerCase() : b.eventType;
      return [
        '🎉 *THANK YOU, ' + b.name + '!* 🎉', '*Jalso Event, Surat*', '',
        'Thank you so much for choosing us for your ' + type + ' on ' + date + '. It was a pleasure to be part of your celebration, and we hope you and your guests enjoyed every moment.', '',
        cartoon, '✅ Payment received in full: ' + rs(b.total), '',
        '*Planning your next event?*', 'We would love to celebrate with you again. Save our details, and please share them with your family and friends.', ''
      ].concat(contactLines(c), '', 'With warm thanks,', c.name + ' and the Jalso Event team 🙏').join('\n');
    }
    if (kind === 'cancelled') {
      const got = paid(b);
      return [
        '❌ *BOOKING CANCELLED*', '*Jalso Event, Surat*', '',
        'Hello ' + b.name + ', your booking below has been cancelled.', ''
      ].concat(what, cartoon, '',
        got > 0 ? ['💰 Amount you paid: ' + rs(got), !b.refundAmount ? 'Refund: No refund' : b.refundMethod ? '*Refund paid: ' + rs(b.refundAmount) + '* (' + b.refundMethod + ')' : '*Refund to be paid to you: ' + rs(b.refundAmount) + '*', ''] : [],
        'If this is a mistake, or you would like to book another date, please contact us.', '', contactLines(c), '', 'We hope to celebrate with you another time.').join('\n');
    }
    return [
      '✅ *BOOKING CONFIRMED*', '*Jalso Event, Surat*', '',
      'Hello ' + b.name + ', thank you for booking with us. This message confirms your booking.', ''
    ].concat(what, '⏳ Duration: ' + b.duration + (b.duration === 1 ? ' hour' : ' hours'), cartoon, '📍 Place: ' + addressText(b), '',
      '💰 Total amount: ' + rs(b.total), 'Advance paid: ' + rs(b.advance) + (b.advance ? ' (' + b.advanceMethod + ')' : ''),
      left > 0 && b.remainingMethod ? 'Remaining paid: ' + rs(left) + ' (' + b.remainingMethod + ')' : '*Remaining amount: ' + rs(left) + '*', '',
      'Please check these details. For any change, contact us.', '', contactLines(c), '', 'We look forward to celebrating with you! 🎉').join('\n');
  }
  const whatsappLink = (b, contact, lang) => sendLink(b.mobile, whatsappText(b, contact, lang));

  // Money in a list of bookings. Cancelled ones count only as refunds.
  function totals(list) {
    const active = list.filter(b => !b.cancelled), off = list.filter(b => b.cancelled), sum = (l, f) => l.reduce((t, b) => t + f(b), 0);
    return { active: active.length, total: sum(active, b => b.total), received: sum(active, paid), due: sum(active, due),
      refunded: sum(off, b => (b.refundMethod ? b.refundAmount : 0)), toRefund: sum(off, b => (b.refundMethod ? 0 : b.refundAmount || 0)) };
  }

  // Bookings of the chosen kinds: upcoming, over (to complete), done, cancelled. The four together are every booking.
  function pick(list, kinds, now, range) {
    const kind = b => { const s = status(b, now); return s === 'live' ? 'upcoming' : s; };
    return list.filter(b => kinds.includes(kind(b)) && inRange(b, range)).sort((a, b) => startOf(a) - startOf(b));
  }

  // The last so many days, today included.
  function lastDays(n, now, by) {
    return { by, from: dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - n + 1)), to: dateKey(now) };
  }

  function toCSV(list, now) {
    const label = { upcoming: 'Upcoming', live: 'Happening now', over: 'To complete', done: 'Completed', cancelled: 'Cancelled' };
    const rows = [['Booking date', 'Event date', 'Event time', 'Part of day', 'Duration (hours)', 'Event type', 'Cartoon', 'Building', 'Area', 'Nearby', 'City', 'State', 'Pincode', 'Customer', 'Mobile', 'Other mobile',
      'Total amount', 'Helper', 'Helper charge (not in total)', 'Advance', 'Advance paid by', 'Remaining', 'Remaining paid by', 'Still to collect', 'Refund', 'Refund paid by', 'Payment files', 'Status', 'Added by']];
    list.forEach(b => rows.push([b.bookingDate, b.eventDate, b.eventTime, periodOf(b), b.duration, b.eventType, costumeNames(b), b.building || b.place || '', b.area || '', b.nearby || '', b.city || '', b.state || '', b.pincode || '', b.name, b.mobile, b.otherMobile,
      b.total, b.helper ? 'Yes' : 'No', b.helper ? b.helperCharge : 0, b.advance, b.advanceMethod, remaining(b), b.remainingMethod, due(b), b.refundAmount || 0, b.refundMethod || '', (b.files || []).length, label[status(b, now)], b.addedBy || '']));
    const cell = v => {
      let t = String(v);
      if (typeof v === 'string' && /^[=+\-@\t\r]/.test(t)) t = "'" + t; // stop Excel running text as a formula
      return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
    };
    return '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n');
  }

  const api = { setCartoons, allCartoons, findCartoon, periodOf, EVENT_TYPES, METHODS, FILTERS, PERIODS, eventDay, afterMidnight, ADDRESS, addressText, dateKey, startOf, endOf, mobileProblem, CONTACT, phoneList, showPhone, instagramLink, cartoonList, checkContact, contactText, sendLink, messageKind, whatsappText, whatsappLink, remaining, paid, due, status, select, costumeNames, cleanMobile, validate, fromBackup, totals, pick, lastDays, toCSV };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Jalso = api;
})(this);
