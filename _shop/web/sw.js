self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
 const p=e.data?.json()||{};
 e.waitUntil(self.registration.showNotification(p.title||'Simmer',{body:p.body||'Review your list',icon:'/garden-192.png',tag:'simmer-buying'}));
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 e.waitUntil(clients.openWindow('/#list'));
});
