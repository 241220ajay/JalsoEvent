// Shared database settings, from the Firebase console. Set this to null to run in test mode.
// These values are public identifiers, not passwords. firestore.rules is what protects the data.
window.JALSO_FIREBASE = {
  apiKey: 'AIzaSyBioPDYzxMMAdpdhGQA3i2kbI_shSWszb4',
  authDomain: 'jalso-event.firebaseapp.com',
  projectId: 'jalso-event',
  storageBucket: 'jalso-event.firebasestorage.app',
  messagingSenderId: '1043956289833',
  appId: '1:1043956289833:web:b45d7e0099a15c49b32738'
};
// Test copies (the preview link and the test app) never touch the live bookings.
if (window.location && /(^|\.)githack\.com$|^jalso\.test$/.test(window.location.hostname)) window.JALSO_FIREBASE = null;
