// 鍵付きサイトの「控えの係」(tools/site/build.mjs が作る)。アプリ 20261126-15・作成 20261201223125
// 一度開いたサイトのファイル(入口・鍵付きアプリ)を端末に控え、電波がなくても控えから開く。
// 開くたびに、電波があれば裏で新しいファイルを取りに行き、控えを入れ替える(次に開いたときから新しい版になる)。
const CACHE = 'kinmu-site-20261201223125';
const FILES = ['./', './index.html', './app.enc'];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('kinmu-site-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// 控えにあるファイルの名前(入口は「./」と「./index.html」を同じに扱う)
function cacheKey(url) {
  const base = new URL('./', self.registration.scope);
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return null;
  const rest = url.pathname.slice(base.pathname.length);
  if (rest === '' || rest === 'index.html') return new URL('./index.html', base).href;
  if (rest === 'app.enc') return new URL('./app.enc', base).href;
  return null;
}

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const key = cacheKey(new URL(req.url));
  if (!key) return;
  ev.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const fresh = fetch(key, { cache: 'no-cache' }).then((res) => {
      if (res && res.ok) cache.put(key, res.clone());
      return res;
    });
    const saved = (await cache.match(key)) || (key.endsWith('/index.html') ? await cache.match(new URL('./', self.registration.scope).href) : null);
    if (saved) {
      ev.waitUntil(fresh.catch(() => {}));
      return saved;
    }
    return fresh;
  })());
});
