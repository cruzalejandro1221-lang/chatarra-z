// Service worker de Giorgio Games: funciona sin conexión y se actualiza solo.
// Código (páginas, scripts, estilos): primero la red, así siempre ves la última versión; si no hay red, la copia guardada.
// Imágenes y video: primero la copia guardada y se refresca en segundo plano.
// Las llamadas a Supabase (otro dominio) nunca pasan por aquí: los datos de la cuenta no se guardan en caché.
const CACHE = 'gg-v26';
const CORE = ['./', 'index.html', 'app.css', 'app.js', 'config.js', 'account.js', 'vendor/supabase.min.js', 'manifest.webmanifest', 'icons/icon-192.png',
  'media/giorgio/cara.webp', 'media/giorgio/principal.webp', 'media/giorgio/feliz.webp', 'media/giorgio/triste.webp', 'media/giorgio/pensando.webp', 'media/giorgio/guino.webp', 'media/giorgio/asoma.webp',
  'game/index.html', 'game/style.css', 'game/js/util.js', 'game/js/data.js', 'game/js/save.js', 'game/js/audio.js',
  'game/js/art.js', 'game/js/art2.js', 'game/js/game.js', 'game/js/ui.js', 'game/js/main.js',
  'clasicos/clasicos.css', 'clasicos/core.js', 'clasicos/vendor/peerjs.min.js',
  'clasicos/chess-engine.js', 'clasicos/chess-worker.js', 'clasicos/ajedrez.js',
  'clasicos/poker-engine.js', 'clasicos/poker.js', 'clasicos/batalla-engine.js', 'clasicos/batalla.js',
  'clasicos/ludo-engine.js', 'clasicos/ludo.js', 'clasicos/clasicos-nuevos.css', 'clasicos/tresenraya.js', 'clasicos/sudoku.js', 'clasicos/pupiletras.js', 'clasicos/tetris.js', 'clasicos/suma.js', 'turbo/js/music.js', 'fiesta/fiesta.css', 'fiesta/data.js', 'fiesta/fiesta.js', 'fiesta/preguntas.js', 'carretilla/index.html', 'carretilla/carretilla.css', 'carretilla/js/art.js', 'carretilla/js/game.js', 'carretilla/img/calle.webp', 'carretilla/img/calle-menu.webp', 'carretilla/img/clientes.webp', 'carretilla/img/letrero.webp', 'carretilla/img/carretilla.webp', 'siete/index.html', 'siete/siete.css', 'siete/js/core.js', 'siete/js/art.js', 'siete/js/net.js', 'siete/js/game.js', 'siete/js/scene3d.js', 'pelea/index.html', 'pelea/pelea.css', 'pelea/js/core.js', 'pelea/js/game.js', 'pelea/media/giorgio/reposo.png', 'pelea/media/giorgio/correr.png', 'pelea/media/giorgio/saltar.png', 'pelea/media/giorgio/golpe.png', 'pelea/media/giorgio/dano.png', 'turbo/index.html', 'turbo/turbo.css', 'turbo/js/levels.js', 'turbo/js/game.js', 'vendor/three-0.160.0.module.min.js', 'guerra/index.html', 'guerra/guerra.css', 'guerra/js/data.js', 'guerra/js/art.js', 'guerra/js/store.js', 'guerra/js/world.js', 'guerra/js/ui.js', 'guerra/js/main.js', 'vendor/phaser-3.80.1.min.js', 'fiesta/reverse.js',
  'media/chatarra-thumb.jpg', 'siete/img/items/monoculo.webp', 'siete/img/items/sardina.webp', 'siete/img/items/pimienta.webp', 'siete/img/items/hielo.webp', 'siete/img/items/ovillo.webp', 'siete/img/items/bola.webp', 'siete/img/items/espejo.webp', 'siete/img/items/robo.webp', 'siete/img/items/leche.webp', 'siete/img/items/remolino.webp', 'siete/img/props/pistola.webp', 'siete/img/props/pistola-frente.webp', 'siete/img/props/maletin.webp', 'siete/img/props/maletin-abierto.webp', 'siete/img/props/carga-agua.webp', 'siete/img/props/carga-vacia.webp',
  'media/covers/siete.webp', 'media/covers/carretilla.webp', 'media/covers/guerra.webp', 'media/covers/turbo.webp', 'media/covers/pelea.webp', 'media/covers/chatarra.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin || req.headers.has('range')) return;
  const code = req.mode === 'navigate' || ['script', 'style', 'worker', 'manifest'].includes(req.destination) || /\.(js|css|html|webmanifest)$/.test(new URL(req.url).pathname);
  if (code) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r.ok && r.status === 200) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
