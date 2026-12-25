// Opens the locked files. Used by the loading page and by the service worker. Every piece is AES-256-GCM: 12 bytes of nonce, then the text and its tag; the piece's own name is signed with it.
const Box = {
  key: raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']),
  async open(key, name, buf) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(buf, 0, 12), additionalData: new TextEncoder().encode(name) }, key, new Uint8Array(buf, 12)); },
  async list(key) { const r = await fetch('d/list', { cache: 'no-cache' }); if (!r.ok) throw new Error('offline'); return JSON.parse(new TextDecoder().decode(await Box.open(key, 'list', await r.arrayBuffer()))); },
  // one locked piece, from this browser's own store when it is there already
  async piece(name, seen) {
    const c = await caches.open('uf-pieces'), had = await c.match('d/' + name); if (had) { const b = await had.arrayBuffer(); seen?.(b.byteLength); return b; }
    for (let go = 0; ; go++) try {
      const r = await fetch('d/' + name); if (!r.ok) throw new Error('piece ' + r.status); let b, n = 0;
      if (seen && r.body) { const parts = [], rd = r.body.getReader(); try { for (;;) { const { value, done } = await rd.read(); if (done) break; parts.push(value); n += value.length; seen(value.length); } } catch (e) { seen(-n); throw e; } b = await new Blob(parts).arrayBuffer(); } else b = await r.arrayBuffer();
      await c.put('d/' + name, new Response(b)).catch(() => {}); return b;
    } catch (e) { if (go > 3) throw e; await new Promise(r => setTimeout(r, 700 * (go + 1))); }
  },
};
