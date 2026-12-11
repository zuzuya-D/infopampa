// InfoPampa · service worker de notificaciones push (Firebase Cloud Messaging).
// Muestra la notificación con el título del comunicado y abre su detalle al pulsarla.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let datos = {};
  try { datos = event.data ? event.data.json() : {}; } catch { datos = {}; }
  const d = datos.data || {};
  const n = datos.notification || {};
  const titulo = d.title || n.title || 'InfoPampa';
  const link = d.link || (datos.fcmOptions && datos.fcmOptions.link) || '/notificaciones';
  event.waitUntil(self.registration.showNotification(titulo, {
    body: d.body || n.body || '',
    icon: '/img/icono-infopampa-192.png',
    lang: 'es',
    tag: link,
    data: { link },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || '/';
  event.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const v of ventanas) {
      if ('focus' in v) { await v.focus(); if ('navigate' in v) return v.navigate(link); return; }
    }
    return self.clients.openWindow(link);
  })());
});
