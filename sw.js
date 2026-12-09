// Service Worker PWA: lưu bộ nhớ đệm thông số xe & công cụ tài chính để dùng khi mất mạng.
const CACHE_NAME = 'vinfast-pwa-v2';

const PRECACHE_URLS = [
  './',
  './index.html',
  './404.html',
  './manifest.webmanifest',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/shared/VinFast-logo.webp',
  './assets/videos/vinfast-intro-poster.webp',
  './css/styles.css',
  './css/home-reference.css',
  './css/home.css',
  './css/verified-products.css',
  './css/support-pages.css',
  './css/destinations.css',
  './css/vehicle-viewer.css',
  './pages/catalog.html',
  './pages/compare.html',
  './pages/product.html',
  './pages/on-road-cost.html',
  './pages/operating-cost.html',
  './pages/installment.html',
  './pages/test-drive.html',
  './js/app.js',
  './js/navigation.js',
  './js/quick-search.js',
  './js/theme.js',
  './js/routes.js',
  './js/components.js',
  './js/swipe.js',
  './js/motion.js',
  './js/home-chrome.js',
  './js/demo-account.js',
  './js/favorite-store.js',
  './js/vehicle-id-store.js',
  './js/recent-vehicles.js',
  './js/home.js',
  './js/catalog.js',
  './js/compare.js',
  './js/product.js',
  './js/destinations.js',
  './js/customer-tools.js',
  './js/driving-budget.js',
  './js/cost-calculations.js',
  './js/loan-chart.js',
  './js/tool-vehicle-picker.js',
  './js/vehicle-specifications.js',
  './js/vehicle-features.js',
  './js/vehicle-detail.js',
  './js/exterior-colors.js',
  './js/color-gallery.js',
  './js/product-markup.js',
  './js/vehicle-viewer.js',
  './js/forms.js',
  './data/products.js',
  './data/vehicle-specifications.js',
  './data/destinations.js',
  './data/accessories.js',
  './data/home-menu.js',
  './data/vehicle-viewers.js',
  './data/exterior-colors.js',
];

function offlinePageResponse() {
  const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Chế độ ngoại tuyến — VinFast mô phỏng</title>
  <style>
    body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;margin:0;padding:32px 20px;background:#0b1120;color:#e5edf9;display:grid;place-items:center;min-height:100dvh;box-sizing:border-box}
    .card{max-width:520px;width:100%;padding:28px;border-radius:16px;background:#131c31;border:1px solid #263451}
    h1{margin:0 0 10px;font-size:24px}
    p{color:#9fb0cc;line-height:1.6}
    .links{display:grid;gap:10px;margin-top:20px}
    a{display:block;padding:12px 14px;border-radius:10px;background:#1464f4;color:#fff;text-decoration:none;font-weight:600;text-align:center}
    a.alt{background:#1c2944;color:#e5edf9;border:1px solid #2d3f63}
  </style>
</head>
<body>
  <main class="card">
    <h1>Đang ngoại tuyến</h1>
    <p>Trang này chưa được lưu sẵn trên thiết bị, nhưng bạn vẫn có thể tra cứu thông số xe và chạy các công cụ tài chính đã đồng bộ sẵn:</p>
    <nav class="links">
      <a href="./pages/catalog.html">Danh mục xe &amp; Trợ lý 30s</a>
      <a href="./pages/compare.html" class="alt">So sánh thông số xe</a>
      <a href="./pages/on-road-cost.html" class="alt">Dự toán chi phí lăn bánh</a>
      <a href="./pages/operating-cost.html" class="alt">Chi phí sử dụng (Điện vs Xăng)</a>
      <a href="./pages/installment.html" class="alt">Dự toán vay trả góp</a>
    </nav>
  </main>
</body>
</html>`;
  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Bỏ qua file video .mp4 (HTTP Range 206) và dữ liệu locator động để không cản trở kiểm thử lỗi mạng.
  if (
    url.pathname.endsWith('.mp4') ||
    url.pathname.endsWith('/locator-public.json') ||
    url.pathname.endsWith('/locator-locations.js')
  ) {
    return;
  }

  const isNavigation =
    req.mode === 'navigate' || req.destination === 'document';
  const isStaticMedia =
    req.destination === 'image' || req.destination === 'font';

  if (isStaticMedia) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          const networkFetch = fetch(req)
            .then((res) => {
              if (res && res.status === 200) cache.put(req, res.clone());
              return res;
            })
            .catch(() => cached);
          return cached || networkFetch;
        }),
      ),
    );
    return;
  }

  // Network-first cho HTML / JS / CSS / JSON để luôn ưu tiên bản mới nhất, tự fallback cache khi mất mạng.
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const exact = await cache.match(req);
        if (exact) return exact;
        if (isNavigation) {
          const stripped = await cache.match(req, { ignoreSearch: true });
          if (stripped) return stripped;
          return offlinePageResponse();
        }
        return new Response('', { status: 503, statusText: 'Offline' });
      }),
  );
});
