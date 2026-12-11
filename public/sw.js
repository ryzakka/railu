// Build script injects a content-derived cache ID and the exact JS/CSS app shell.
// No account data, cloud requests, or user saves are cached.
const CACHE='rail-u-static-DEV';
const SHELL=/* BUILD_SHELL */ [];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL))));
// Don't forcibly activate while a player is still running the previous version.
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rail-u-static-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||r.headers.has('authorization'))return;
 const scope=new URL(self.registration.scope);if(!u.pathname.startsWith(scope.pathname))return;
 const path=u.pathname.slice(scope.pathname.length);
 // Keep the document and compiled chunks on the same installed release.
 if(r.mode==='navigate'){e.respondWith(caches.open(CACHE).then(c=>c.match('./index.html')).then(res=>res||fetch(r)));return;}
 if(path==='audio/world-audio.json'){e.respondWith(fetch(r).catch(()=>new Response('{}',{headers:{'Content-Type':'application/json'}})));return;}
 if(!/^(?:assets\/|audio\/|icon-\d+\.png$|manifest\.webmanifest$)/.test(path))return;
 e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(r);if(hit)return hit;const res=await fetch(r);if(res.ok&&res.type==='basic'){try{await c.put(r,res.clone());}catch{/* quota: do not interrupt play */}}return res;}));
});
