/* Guarda o app no aparelho. Com internet, busca a versão nova; sem internet, usa a guardada. */
const APP = 'app-v1', LIB = 'bibliotecas', ARQ = 'arquivos', LISTA = ["./index.html", "./manifest.webmanifest", "./app-extra.js", "./app.css", "./app.js", "./base.js", "./dados.js", "./edital.js", "./ia.js", "./icone-180.png", "./icone-192.png", "./icone-512.png", "./icone-maskable.png", "./importar.js", "./local.js", "./motor.js", "./plano.js", "./propostas.js", "./questoes.js", "./resumos-base.js", "./resumos.js", "./telas-estudo.js", "./telas-gestao.js", "./telas-treino.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(LISTA.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('app-') && k !== APP).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.origin === location.origin) {
    if (u.pathname.includes('/arquivo/')) return e.respondWith(caches.open(ARQ).then(c => c.match(r.url)).then(x => x || new Response('Arquivo não encontrado neste aparelho.', {status: 404, headers: {'Content-Type': 'text/plain;charset=utf-8'}})));
    if (!u.href.startsWith(self.registration.scope)) return;
    e.respondWith((async () => { const c = await caches.open(APP), ch = r.mode === 'navigate' ? './index.html' : r; try { const x = await fetch(r.mode === 'navigate' ? r : new Request(r, {cache: 'no-cache'}), {signal: AbortSignal.timeout(6000)}); if (x.ok) c.put(ch, x.clone()); return x; } catch (_) { return (await c.match(ch, {ignoreSearch: true})) || Response.error(); } })());
  } else if (/^(fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)$/.test(u.hostname))
    e.respondWith(caches.open(LIB).then(async c => { const g = await c.match(r); if (g) return g; const x = await fetch(r); if (x.ok || x.type === 'opaque') c.put(r, x.clone()); return x; }));
});
