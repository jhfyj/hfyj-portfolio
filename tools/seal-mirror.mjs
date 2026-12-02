// Locks the Mirror Physics case study (Jen, Dec 2).
//
//   MIRROR_PASS=... node tools/seal-mirror.mjs
//
// Reads the private source, _private/mirror/content.html and _private/mirror/media/*
// (git-ignored: the repo is public, so the readable page must never be committed),
// and writes:
//   - mirror.html: the #sealed block, the page encrypted with AES-GCM
//   - assets/mirror/<file>.bin: each picture and clip, encrypted with the same key
//     (12-byte IV, then ciphertext)
// The key comes from the password through PBKDF2-SHA-256; mirror-gate.js does the
// same in the browser. The password itself is never written anywhere.
// Run it again after any edit to the private source, or to change the password.

import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pass = process.env.MIRROR_PASS;
if (!pass) { console.error('Set MIRROR_PASS to the password first.'); process.exit(1); }

const src = resolve(root, '_private/mirror');
const mediaDir = resolve(src, 'media');
const outDir = resolve(root, 'assets/mirror');
const pagePath = resolve(root, 'mirror.html');
const ITERATIONS = 310000;

const html = readFileSync(resolve(src, 'content.html'), 'utf8');
const files = readdirSync(mediaDir).filter((f) => !f.startsWith('.'));

// Every data-seal / data-poster in the page must have its file.
const wanted = [...html.matchAll(/data-(?:seal|poster)="([^"]+)"/g)].map((m) => m[1]);
const missing = wanted.filter((f) => !files.includes(f));
if (missing.length) { console.error('Missing media: ' + missing.join(', ')); process.exit(1); }

const salt = crypto.getRandomValues(new Uint8Array(16));
const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);

const b64 = (u) => Buffer.from(u).toString('base64');
async function seal(data) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data));
    return { iv, ct };
}

// The page.
const sealedPage = await seal(new TextEncoder().encode(html));
const payload = JSON.stringify({ v: 1, s: b64(salt), i: ITERATIONS, iv: b64(sealedPage.iv), d: b64(sealedPage.ct) });
let page = readFileSync(pagePath, 'utf8');
const slot = /(<script type="application\/json" id="sealed">)[\s\S]*?(<\/script>)/;
if (!slot.test(page)) { console.error('No #sealed block in mirror.html'); process.exit(1); }
page = page.replace(slot, (_, open, close) => open + payload + close);
writeFileSync(pagePath, page);

// The media: only what the page uses.
if (existsSync(outDir)) rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
let total = 0;
for (const f of [...new Set(wanted)]) {
    const { iv, ct } = await seal(readFileSync(resolve(mediaDir, f)));
    const buf = Buffer.concat([Buffer.from(iv), Buffer.from(ct)]);
    writeFileSync(resolve(outDir, f + '.bin'), buf);
    total += buf.length;
}
console.log(`Sealed the page (${(payload.length / 1024).toFixed(1)} KB) and ${new Set(wanted).size} media files (${(total / 1048576).toFixed(2)} MB).`);
