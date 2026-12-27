/* Logins, users and bookings. Two versions with the same functions:
   testStore keeps everything in this browser; liveStore uses the shared Firebase database. */
(function () {
  'use strict';
  const fail = text => Object.assign(new Error(text), { friendly: true });
  const cleanEmail = v => String(v || '').trim().toLowerCase();
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

  function checkUser(u) {
    if (!u.name) throw fail('Enter the name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u.email)) throw fail('Enter a full email address.');
    if (u.password.length < 8) throw fail('Use a password of at least 8 characters.');
  }

  /* ---------- Test mode ---------- */
  function testStore() {
    const FILE = 'jalso-event-test-file-', BOOKINGS = 'jalso-event-bookings', USERS = 'jalso-event-test-users', SESSION = 'jalso-event-test-session', CONTACT = 'jalso-event-test-contact', CARTOONS = 'jalso-event-test-cartoons', LANGUAGE = 'jalso-event-test-language';
    let me = null, onSession, onBookings, onUsers, onContact, onCartoons, onLanguage;

    function readList(key) {
      let raw;
      try { raw = localStorage.getItem(key); } catch (e) { throw fail('This browser is blocking storage. Turn off private browsing or use another browser.'); }
      if (!raw) return [];
      try { const v = JSON.parse(raw); if (Array.isArray(v)) return v; } catch (e) { /* handled below */ }
      throw fail('The saved test data could not be read.');
    }
    function writeList(key, list) {
      try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) { throw fail('Not saved. This browser could not store the data.'); }
    }
    const hex = buf => [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
    async function hash(password, salt) {
      if (!window.crypto || !crypto.subtle) throw fail('Open the site with its https link to sign in.');
      const enc = new TextEncoder(), key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
      return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 200000 }, key, 256));
    }
    const publicUser = u => ({ id: u.id, name: u.name, email: u.email, role: u.role, active: u.active });
    function setMe(u) {
      me = u ? publicUser(u) : null;
      try { if (me) sessionStorage.setItem(SESSION, me.id); else sessionStorage.removeItem(SESSION); } catch (e) { /* stays signed in until reload */ }
      onSession(me);
    }
    async function create(u) {
      const users = readList(USERS), email = cleanEmail(u.email);
      checkUser(Object.assign({}, u, { email }));
      if (users.some(x => x.email === email)) throw fail('This email already has an account.');
      const salt = newId(), rec = { id: newId(), name: u.name, email, role: u.role, active: true, salt, hash: await hash(u.password, salt) };
      writeList(USERS, readList(USERS).concat(rec));
      if (onUsers) onUsers(readList(USERS).map(publicUser));
      return rec;
    }
    const change = fn => { const next = fn(readList(BOOKINGS)); writeList(BOOKINGS, next); if (onBookings) onBookings(next); };

    return {
      mode: 'test',
      needsAdmin: () => !readList(USERS).length,
      async start(cb) {
        onSession = cb;
        let id = null;
        try { id = sessionStorage.getItem(SESSION); } catch (e) { /* not signed in */ }
        setMe(readList(USERS).find(u => u.id === id && u.active));
        window.addEventListener('storage', e => {
          if (e.key === BOOKINGS && onBookings) onBookings(readList(BOOKINGS));
          if (e.key === USERS && me && !readList(USERS).some(u => u.id === me.id && u.active)) setMe(null);
        });
      },
      async createAdmin(u) {
        if (!this.needsAdmin()) throw fail('An admin account already exists. Sign in instead.');
        setMe(await create(Object.assign({}, u, { role: 'admin' })));
      },
      async signIn(email, password) {
        const u = readList(USERS).find(x => x.email === cleanEmail(email));
        if (!u || (await hash(password, u.salt)) !== u.hash) throw fail('The email or password is not correct.');
        if (!u.active) throw fail('This account no longer has access. Ask the admin.');
        setMe(u);
      },
      async signOut() { setMe(null); },
      watchBookings(cb) { onBookings = cb; cb(readList(BOOKINGS)); return () => { onBookings = null; }; },
      async addBooking(b) { change(l => l.concat(b)); },
      async updateBooking(id, c) { change(l => l.map(b => (b.id === id ? Object.assign({}, b, c) : b))); },
      async deleteBooking(id, fileIds) {
        change(l => l.filter(b => b.id !== id));
        (fileIds || []).forEach(x => localStorage.removeItem(FILE + x));
      },
      async addFile(file) {
        try { localStorage.setItem(FILE + file.id, JSON.stringify(file)); }
        catch (e) { throw fail('Not saved. Test mode has room for only a few files in this browser.'); }
      },
      async getFile(id) { const raw = localStorage.getItem(FILE + id); return raw ? JSON.parse(raw) : null; },
      async restore(list) { change(l => { const m = new Map(l.map(b => [b.id, b])); list.forEach(b => m.set(b.id, b)); return [...m.values()]; }); },
      watchLanguage(cb) {
        onLanguage = cb;
        let l = null;
        try { l = JSON.parse(localStorage.getItem(LANGUAGE)); } catch (e) { /* English */ }
        cb(l);
        return () => { onLanguage = null; };
      },
      async saveLanguage(l) {
        try { localStorage.setItem(LANGUAGE, JSON.stringify(l)); } catch (e) { throw fail('Not saved. This browser could not store the data.'); }
        if (onLanguage) onLanguage(l);
      },
      watchCartoons(cb) { onCartoons = cb; cb(readList(CARTOONS)); return () => { onCartoons = null; }; },
      async saveCartoon(c) { const next = readList(CARTOONS).filter(x => x.id !== c.id).concat(c); writeList(CARTOONS, next); if (onCartoons) onCartoons(next); },
      watchContact(cb) {
        onContact = cb;
        let c = null;
        try { c = JSON.parse(localStorage.getItem(CONTACT)); } catch (e) { /* use the default */ }
        cb(c);
        return () => { onContact = null; };
      },
      async saveContact(c) {
        try { localStorage.setItem(CONTACT, JSON.stringify(c)); } catch (e) { throw fail('Not saved. This browser could not store the data.'); }
        if (onContact) onContact(c);
      },
      watchUsers(cb) { onUsers = cb; cb(readList(USERS).map(publicUser)); return () => { onUsers = null; }; },
      async addUser(u) { await create(u); },
      async setUserActive(id, active) { writeList(USERS, readList(USERS).map(u => (u.id === id ? Object.assign({}, u, { active }) : u))); if (onUsers) onUsers(readList(USERS).map(publicUser)); }
    };
  }

  /* ---------- Shared database ---------- */
  function liveStore(config) {
    let F, auth, db, stopProfile = null, denied = '';
    const MESSAGES = {
      'auth/invalid-credential': 'The email or password is not correct.', 'auth/wrong-password': 'The email or password is not correct.', 'auth/user-not-found': 'The email or password is not correct.',
      'auth/invalid-email': 'Enter a full email address.', 'auth/too-many-requests': 'Too many attempts. Wait a few minutes, then try again.',
      'auth/network-request-failed': 'No internet connection. Check it, then try again.', 'auth/email-already-in-use': 'This email already has an account.',
      'auth/weak-password': 'Use a stronger password.', 'permission-denied': 'Your account is not allowed to do this. Ask the admin.', unavailable: 'No internet connection. Check it, then try again.'
    };
    const nice = e => (e && e.friendly ? e : fail(MESSAGES[e && e.code] || 'Something went wrong (' + ((e && e.code) || 'unknown') + '). Try again.'));
    // Firestore waits silently when offline, so stop waiting and say so.
    async function send(p, wait) {
      let t;
      const slow = new Promise((_, no) => { t = setTimeout(() => no(fail('No reply from the database yet. Check the internet and look at the list before saving again.')), wait || 15000); });
      try { return await Promise.race([p, slow]); } catch (e) { throw nice(e); } finally { clearTimeout(t); }
    }
    const list = snap => snap.docs.map(d => Object.assign({}, d.data(), { id: d.id }));
    const booking = id => F.doc(db, 'bookings', id), user = id => F.doc(db, 'users', id);
    const loadSdk = () => new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = 'js/vendor/firebase.js'; s.onload = ok; s.onerror = () => no(fail('The site did not load fully. Reload the page.'));
      document.head.append(s);
    });

    return {
      mode: 'live',
      needsAdmin: () => false,
      async start(cb) {
        await loadSdk();
        F = window.JalsoFirebase;
        const app = F.initializeApp(config);
        auth = F.getAuth(app); db = F.getFirestore(app);
        F.onAuthStateChanged(auth, async account => {
          if (stopProfile) { stopProfile(); stopProfile = null; }
          if (!account) { cb(null, denied); denied = ''; return; }
          const leave = text => { denied = text; F.signOut(auth); };
          try {
            if (!(await F.getDoc(user(account.uid))).exists()) {
              // Only the owner email written in firestore.rules can do this; everyone else is refused.
              await F.setDoc(user(account.uid), { name: account.email.split('@')[0], email: account.email, role: 'admin', active: true });
            }
          } catch (e) {
            leave(e.code === 'permission-denied' ? 'This account does not have access. Ask the admin.' : nice(e).message);
            return;
          }
          if (auth.currentUser !== account) return;
          let shown = '';
          stopProfile = F.onSnapshot(user(account.uid), snap => {
            const u = snap.data();
            if (!u || !u.active) { leave('This account no longer has access. Ask the admin.'); return; }
            const key = JSON.stringify([u.name, u.role]);
            if (key !== shown) { shown = key; cb(Object.assign({}, u, { id: account.uid })); }
          }, () => leave('This account no longer has access. Ask the admin.'));
        });
      },
      async signIn(email, password) { await send(F.signInWithEmailAndPassword(auth, cleanEmail(email), password)); },
      async signOut() { await send(F.signOut(auth)); },
      async resetPassword(email) {
        try { await send(F.sendPasswordResetEmail(auth, cleanEmail(email))); }
        catch (e) { if (e.message !== MESSAGES['auth/user-not-found']) throw e; }
      },
      watchBookings: (cb, onError) => F.onSnapshot(F.collection(db, 'bookings'), s => cb(list(s)), e => onError(nice(e))),
      addBooking: b => send(F.setDoc(booking(b.id), b)),
      updateBooking: (id, c) => send(F.updateDoc(booking(id), c)),
      async deleteBooking(id, fileIds) {
        await send(F.deleteDoc(booking(id)));
        for (const x of fileIds || []) await send(F.deleteDoc(F.doc(db, 'files', x)));
      },
      // Kept in Firestore because Firebase file storage needs the paid plan. Loaded only when opened.
      addFile: file => send(F.setDoc(F.doc(db, 'files', file.id), file), 90000),
      async getFile(id) { const s = await send(F.getDoc(F.doc(db, 'files', id)), 60000); return s.exists() ? s.data() : null; },
      async restore(items) {
        for (let i = 0; i < items.length; i += 400) {
          const batch = F.writeBatch(db);
          items.slice(i, i + 400).forEach(b => batch.set(booking(b.id), b));
          await send(batch.commit());
        }
      },
      watchLanguage: (cb, onError) => F.onSnapshot(F.doc(db, 'settings', 'language'), s => cb(s.data() || null), e => onError(nice(e))),
      saveLanguage: l => send(F.setDoc(F.doc(db, 'settings', 'language'), l)),
      watchCartoons: (cb, onError) => F.onSnapshot(F.collection(db, 'cartoons'), s => cb(list(s)), e => onError(nice(e))),
      saveCartoon: c => send(F.setDoc(F.doc(db, 'cartoons', c.id), c), 60000),
      watchContact: (cb, onError) => F.onSnapshot(F.doc(db, 'settings', 'contact'), s => cb(s.data() || null), e => onError(nice(e))),
      saveContact: c => send(F.setDoc(F.doc(db, 'settings', 'contact'), c)),
      watchUsers: (cb, onError) => F.onSnapshot(F.collection(db, 'users'), s => cb(list(s)), e => onError(nice(e))),
      async addUser(u) {
        const email = cleanEmail(u.email);
        checkUser(Object.assign({}, u, { email }));
        // A second, temporary connection creates the login so the admin stays signed in.
        const app = F.initializeApp(config, 'add-user-' + newId());
        try {
          const cred = await send(F.createUserWithEmailAndPassword(F.initializeAuth(app, { persistence: F.inMemoryPersistence }), email, u.password));
          try { await send(F.setDoc(user(cred.user.uid), { name: u.name, email, role: u.role, active: true })); }
          catch (e) { await F.deleteUser(cred.user).catch(() => {}); throw e; }
        } finally { F.deleteApp(app).catch(() => {}); }
      },
      setUserActive: (id, active) => send(F.updateDoc(user(id), { active }))
    };
  }

  window.JalsoStore = window.JALSO_FIREBASE ? liveStore(window.JALSO_FIREBASE) : testStore();
  window.JalsoStore.newId = newId;
})();
