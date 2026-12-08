// 오늘의 초성 서비스 워커: 홈 화면 앱 실행과 오프라인 대비
const V = 'momo-v2';
const SHELL = ['/', '/assets/garden.webp', '/assets/momo.png', '/assets/icon-192.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return; // 랭킹 서버·광고·통계는 건드리지 않음
  if (r.mode === 'navigate') {
    // 페이지는 항상 최신 버전을 먼저, 오프라인일 때만 저장본
    e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('/'))));
    return;
  }
  // 그림 파일은 저장본을 먼저 보여주고 뒤에서 새로 받아 둠
  e.respondWith(caches.match(r).then(m => {
    const net = fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); } return res; }).catch(() => m);
    return m || net;
  }));
});

// 새 문제 알림 (웹 푸시)
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || '🐰 오늘의 초성', {
    body: d.body || '새 초성 5문제가 나왔어요!',
    icon: '/assets/icon-192.png',
    tag: 'daily', renotify: true,
    data: { url: d.url || '/?utm_source=push&utm_medium=daily' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/', location.origin).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) if (new URL(w.url).origin === location.origin && 'focus' in w) return w.focus().then(c => c.navigate ? c.navigate(url) : c);
    return clients.openWindow(url);
  }));
});
