/* 키워드 노트 — 오프라인 캐시 (화면 파일 + CDN 라이브러리)
   같은 주소의 파일 = 네트워크 우선(새 배포 즉시 반영), 실패하면 캐시
   CDN(폰트·Firebase·SheetJS) = 캐시 우선 (버전 고정 주소라 안전)
   Firestore·로그인 요청은 건드리지 않음 */
const CACHE = 'kn-v1';
const CDN = /^(www\.gstatic\.com|cdn\.jsdelivr\.net|cdn\.sheetjs\.com)$/;

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './index.html']).catch(() => {})));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    e.respondWith(
      fetch(r).then(res => {
        if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
        return res;
      }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./index.html')).then(m => m || caches.match('./')))
    );
    return;
  }
  if (CDN.test(u.hostname)) {
    e.respondWith(
      caches.match(r).then(m => m || fetch(r).then(res => {
        if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
        return res;
      }))
    );
  }
});
