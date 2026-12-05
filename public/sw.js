const CACHE='gesture-lab-web-0.10.1';
const ASSETS=['./index.html','./web-app.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png','./example_project.json','./calligrafia.json','./pennelli-temporali.json','./print-toolkit.zip','./reactive-brushes.json','./reactive-example.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('gesture-lab-web-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{let u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||u.pathname.startsWith('/api/'))return;if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('./index.html')));return;}e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request)));});
