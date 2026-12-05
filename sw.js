/* Service worker for el.gridkort.dk. It is here so phones offer to install the map as an app: Android's
   browsers want a service worker that answers page loads before they show their install dialog.

   It keeps nothing. A page load goes to the network as before (with navigation preload, so it is not slower);
   only when there is no connection does it answer with a short page that says so. The live numbers
   (data.json, hist.json, prices.json, api.gridkort.dk) and everything else never pass through it.

   To take it out again, replace this file with:
     self.addEventListener('install', () => self.skipWaiting());
     self.addEventListener('activate', () => self.registration.unregister());
   and remove the register() call (index.html; source: src/index.template.html in danmarks-elnet). */
'use strict';
const OFFLINE = `<!doctype html><html lang="da"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ingen forbindelse · Danmarks Elnet</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#FAF7F2;color:#2B2B2B;font:16px/1.5 system-ui,sans-serif;text-align:center;padding:24px;box-sizing:border-box">
<div><h1 style="font-size:20px">Ingen forbindelse</h1><p>Kortet kan ikke hentes lige nu. Prøv igen, når telefonen er på nettet.</p>
<p lang="en" style="color:#6B5F52">No connection. Try again when you are online.</p>
<p><button onclick="location.reload()" style="font:inherit;padding:10px 18px;border-radius:999px;border:1px solid #DDD3C5;background:#FFFDF9;color:#2B2B2B">Prøv igen</button></p></div>`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith((async () => {
    try {
      return (await e.preloadResponse) || await fetch(e.request);
    } catch (err) {
      return new Response(OFFLINE, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
  })());
});
