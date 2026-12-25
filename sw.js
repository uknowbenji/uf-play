// Answers everything under play/ with the unlocked file. Nothing unlocked is ever sent anywhere or stored.
importScripts('box.js');
const ROOT = new URL('./', location.href).pathname, PLAY = ROOT + 'play/'; let state = null;
const open = () => state ??= (async () => { const r = await (await caches.open('uf-key')).match('key'); if (!r) throw new Error('no key'); const key = await Box.key(await r.arrayBuffer()); return { key, files: (await Box.list(key)).files }; })().catch(e => { state = null; throw e; });
addEventListener('install', () => skipWaiting()); addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('message', e => { if (e.data === 'again') { state = null; e.ports[0]?.postMessage('ok'); } });
async function serve(p, nav) {
  let s; try { s = await open(); } catch { return nav ? Response.redirect(ROOT, 302) : new Response('locked', { status: 503 }); }
  const f = Object.hasOwn(s.files, p) ? s.files[p] : null; if (!f) return new Response('Not found', { status: 404 }); const get = async i => new Uint8Array(await Box.open(s.key, f.p[i], await Box.piece(f.p[i]))); let i = 0, next = null;
  const body = f.p.length === 1 ? await get(0) : new ReadableStream({ async pull(c) { const at = i++, now = next || get(at); next = i < f.p.length ? get(i) : null; next?.catch(() => {}); c.enqueue(await now); if (!next) c.close(); } }, { highWaterMark: 0 });
  return new Response(body, { headers: { 'content-type': f.t, 'content-length': String(f.s), 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp', 'cross-origin-resource-policy': 'same-origin', 'referrer-policy': 'no-referrer' } });
}
addEventListener('fetch', e => { const u = new URL(e.request.url); if (u.origin === location.origin && u.pathname.startsWith(PLAY)) e.respondWith(serve(decodeURIComponent(u.pathname.slice(PLAY.length)) || 'index.html', e.request.mode === 'navigate')); });
