/* The favicon is a file at a fixed address, not only a data: URL in <head>.

   Browsers and crawlers ask for /favicon.ico on their own, and Google shows only a favicon it can
   fetch from a fixed address, so an inline data: icon is not enough and /favicon.ico answered 404.
   favicon.svg is the tab icon from danmarks-elnet build.js as it is; favicon.ico carries it at
   16, 32 and 48 px. Both are drawn by danmarks-elnet app-icons.js.

   node --test test/*.test.js */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel));
const LINKS = ['<link rel="icon" href="/favicon.ico" sizes="any">',
               '<link rel="icon" href="/favicon.svg" type="image/svg+xml">'];

test('index.html links the icon files instead of a data: URL', () => {
  const head = read('index.html').toString('utf8').split('</head>')[0];
  for (const link of LINKS) assert.ok(head.includes(link), link);
  assert.equal(head.includes('href="data:image/svg+xml'), false);
});

test('favicon.ico holds the icon at 16, 32 and 48 px', () => {
  const b = read('favicon.ico');
  assert.deepEqual([b.readUInt16LE(0), b.readUInt16LE(2)], [0, 1], 'ICO header');
  const n = b.readUInt16LE(4), sizes = [];
  for (let i = 0; i < n; i++) {
    const e = 6 + 16 * i, w = b[e] || 256, len = b.readUInt32LE(e + 8), off = b.readUInt32LE(e + 12);
    assert.ok(off + len <= b.length, 'entry inside the file');
    assert.deepEqual([...b.subarray(off, off + 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 'PNG entry');
    assert.equal(b.readUInt32BE(off + 16), w, 'PNG width matches the directory');
    sizes.push(w);
  }
  assert.deepEqual(sizes, [16, 32, 48]);
});

test('favicon.svg is the tab icon', () => {
  const svg = read('favicon.svg').toString('utf8');
  assert.ok(svg.startsWith('<svg') && svg.trimEnd().endsWith('</svg>'));
  assert.ok(svg.includes("viewBox='0 0 32 32'"));
  assert.ok(svg.includes("fill='#FAF7F2'"), 'the paper tile of the gridkort.dk family');
});

/* read, not run: the other test files run assemble.js at the same time, and two runs race on cloudflare/dist */
test('assemble.js takes the icon files along to Cloudflare', () => {
  const src = read('cloudflare/assemble.js').toString('utf8');
  const files = src.slice(src.indexOf('const FILES = ['), src.indexOf('];'));
  for (const rel of ['favicon.ico', 'favicon.svg']) assert.ok(files.includes(`'${rel}'`), rel);
});
