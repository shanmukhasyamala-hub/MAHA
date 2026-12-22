/* eslint-disable no-undef */
// MAHA — Firebase Cloud Messaging (FCM) Web Push Service Worker (Spark Plan)
importScripts('https://www.gstatic.com/firebasejs/10.12.5/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.5/firebase-messaging-compat.js');

const DAY_HEADERS = [
  'Adivaram • Om Suryaya Namah',
  'Somavaram Reminder • Om Namah Shivaya',
  'Mangalavaram • Jai Hanuman',
  'Budhavaram • Om Gam Ganapataye',
  'Guruvaram • Om Sai Ram',
  'Shukravaram • Sri Mahalakshmi',
  'Shanivaram • Govinda Govinda',
];

const DAY_ICONS = [
  '/assets/deities/sunday-avatar.png',
  '/assets/deities/monday-avatar.png',
  '/assets/deities/tuesday-avatar.png',
  '/assets/deities/wednesday-avatar.png',
  '/assets/deities/thursday-avatar.png',
  '/assets/deities/friday-avatar.png',
  '/assets/deities/saturday-avatar.png',
];

try {
  firebase.initializeApp({
    apiKey: 'AIzaSyCxK0f5d3jaGI6uo5A0l4klbwdY4S2vu2k',
    authDomain: 'maha-7405d.firebaseapp.com',
    projectId: 'maha-7405d',
    storageBucket: 'maha-7405d.firebasestorage.app',
    messagingSenderId: '1055584008524',
    appId: '1:1055584008524:web:00b668485c897a2c7e77e9',
    measurementId: 'G-QMVHL45TVH',
  });

  const messaging = firebase.messaging();
  messaging.onBackgroundMessage((payload) => {
    const dayIdx = new Date().getDay();
    const title = payload.notification?.title || DAY_HEADERS[dayIdx] || 'MAHA Reminder';
    const body = payload.notification?.body || 'Maha Amma, water thagu! (Target: 8 glasses today)';
    self.registration.showNotification(title, {
      body,
      icon: payload.notification?.icon || DAY_ICONS[dayIdx] || '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      data: payload.data || {},
    });
  });
} catch (err) {
  console.warn('FCM Service Worker init fallback:', err);
}

self.addEventListener('push', (event) => {
  if (!event.data) return;
  try {
    const data = event.data.json();
    const dayIdx = new Date().getDay();
    const title = data.notification?.title || data.title || DAY_HEADERS[dayIdx] || 'MAHA';
    const body = data.notification?.body || data.body || 'Maha Amma, water thagu!';
    event.waitUntil(
      self.registration.showNotification(title, {
        body,
        icon: DAY_ICONS[dayIdx] || '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
      })
    );
  } catch (err) {
    // Ignore malformed push payload
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow('/');
      return undefined;
    })
  );
});
