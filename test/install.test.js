/* The map can be installed as an app on a phone: manifest, icons and a service worker beside index.html.

   Android's browsers offer to install a site only when it links a web app manifest with a name, a start
   address, display standalone and 192 px and 512 px icons, and has a service worker that answers page
   loads. iOS reads the same manifest and apple-touch-icon.png when a visitor adds the page to the home
   screen. The source of the page is src/index.template.html in danmarks-elnet (theme:privat).

   node --test test/*.test.js */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const pngSize = rel => {
  const b = fs.readFileSync(path.join(root, rel));
  assert.deepEqual([...b.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], rel);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};
const APP_FILES = ['manifest.webmanifest', 'sw.js', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

test('index.html links the manifest, the iOS icon and the theme colour', () => {
  const head = read('index.html').split('</head>')[0];
  assert.ok(head.includes('<link rel="manifest" href="/manifest.webmanifest">'));
  assert.ok(head.includes('<link rel="apple-touch-icon" href="/apple-touch-icon.png">'));
  assert.ok(head.includes('<meta name="theme-color" content="#FAF7F2">'));
});

test('the manifest says what an installed app needs, and its icons are there at their sizes', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.name, 'Danmarks Elnet');
  assert.ok(m.short_name.length <= 12, 'the home screen cuts longer names');
  assert.deepEqual([m.id, m.start_url, m.scope, m.display], ['/', '/', '/', 'standalone']);
  assert.equal(m.theme_color, '#FAF7F2');
  assert.equal(m.background_color, '#FAF7F2');
  const have = new Set(m.icons.map(i => `${i.sizes} ${i.purpose || 'any'}`));
  for (const want of ['192x192 any', '512x512 any', '512x512 maskable']) assert.ok(have.has(want), want);
  for (const i of m.icons) {
    const w = +i.sizes.split('x')[0];
    assert.deepEqual(pngSize(i.src.replace(/^\//, '')), [w, w], i.src);
  }
  assert.deepEqual(pngSize('apple-touch-icon.png'), [180, 180]);
});

test('the service worker only answers page loads and keeps nothing', () => {
  const sw = read('sw.js');
  assert.ok(sw.includes("addEventListener('fetch'"));
  assert.ok(sw.includes("e.request.mode !== 'navigate'"), 'data.json, hist.json, prices.json and the API go straight to the network');
  assert.equal(sw.includes('caches.'), false, 'nothing to go stale');
  const html = read('index.html');
  assert.ok(html.includes("navigator.serviceWorker.register('/sw.js')"));
  assert.ok(html.includes("location.protocol === 'https:'"));
});

test('the install button and the iOS steps are in the page, hidden until they apply', () => {
  const html = read('index.html');
  assert.ok(html.includes('<div id="instChip" class="inst" hidden>'));
  assert.ok(html.includes('id="sheetInst" type="button" hidden'));
  assert.ok(html.includes('<dialog id="instDlg"'));
  assert.ok(html.includes('Føj til hjemmeskærm') && html.includes('Add to Home Screen'));
});

test('assemble.js takes the app files along to Cloudflare', () => {
  const built = spawnSync(process.execPath, ['cloudflare/assemble.js'], { cwd: root, encoding: 'utf8' });
  assert.equal(built.status, 0, built.stderr || built.stdout);
  for (const rel of APP_FILES) {
    assert.deepEqual(fs.readFileSync(path.join(root, 'cloudflare', 'dist', rel)), fs.readFileSync(path.join(root, rel)), rel);
  }
});
