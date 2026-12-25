// The loading page: takes the key from the link (the part after #, which a browser never sends to the server), fetches what the start needs, then goes in.
const say = t => { document.querySelector('#say').textContent = t; }, stop = t => { say(t); document.querySelector('#bar').hidden = true; };
const raw = t => { try { const b = Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); return b.length === 32 ? b : null; } catch { return null; } };
(async () => {
  if (matchMedia('(hover: none) and (pointer: coarse)').matches) return stop('Open this link on a computer with a keyboard and mouse.');
  if (!('serviceWorker' in navigator) || !window.caches) return stop('This browser window cannot open it. Use Chrome, and not a private window.');
  const keep = await caches.open('uf-key'), given = raw(location.hash.slice(1)), old = await keep.match('key'), k = given || (old && new Uint8Array(await old.arrayBuffer())); if (!k) return stop('This link is not complete. Ask for the whole link and open it again.');
  const key = await Box.key(k); let list; try { list = await Box.list(key); } catch (e) { return stop(e.message === 'offline' || e instanceof TypeError ? 'No connection. Reload the page to try again.' : 'This link does not work any more. Ask for a new one.'); }
  await keep.put('key', new Response(k)); let reg; try { reg = await navigator.serviceWorker.register('sw.js'); } catch (e) { console.error(e); return stop(navigator.onLine ? 'This browser cannot open it. Open the same link in Chrome.' : 'No connection. Reload the page to try again.'); } await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(r => { navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }); setTimeout(r, 4000); });
  await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; (navigator.serviceWorker.controller || reg.active).postMessage('again', [c.port2]); setTimeout(r, 2000); });
  const mine = new Set(Object.values(list.files).flatMap(f => f.p)), store = await caches.open('uf-pieces'); for (const q of await store.keys()) if (!mine.has(q.url.split('/').pop())) await store.delete(q);          // pieces of an older version
  const need = list.first.flatMap(n => list.files[n].p), all = list.first.reduce((a, n) => a + list.files[n].s, 0), mb = v => Math.round(v / 1e6); let got = 0, at = 0; document.querySelector('#bar').hidden = false;
  const show = n => { got += n; say(`Loading ${Math.min(mb(got), mb(all))} of ${mb(all)} MB`); document.querySelector('#bar i').style.width = Math.min(100, got / all * 100) + '%'; };
  await Promise.all(Array.from({ length: 6 }, async () => { while (at < need.length) await Box.piece(need[at++], show); })); say('Going in'); location.replace('play/');
})().catch(e => { console.error(e); stop('It could not load. Reload the page to try again.'); });
