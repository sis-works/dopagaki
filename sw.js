/* 電波がなくても遊べるようにするための仕組み（service worker）
   方針: 先に端末に残した版をすぐ出し、裏でネットから新しい版を取って入れ替えておく。
   そのため、更新を push したあとは「1回開いて、もう1回開き直す」と新しい版になる。
   ファイルを足したり名前を変えたりしたときは、FILES と VERSION を直す。 */
const VERSION = 'dopagaki-v1';
const FILES = ['./', 'index.html', 'style.css', 'game.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

// 古い版の置き場を消す
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// 自分のファイルと Google Fonts（字体）だけを残す。字体も残るので、2回目からは電波がなくても同じ見た目になる
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const mine = u.origin === location.origin;
  const font = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (!mine && !font) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: mine });
    const net = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone());
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
