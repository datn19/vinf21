const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const base =
  local && location.protocol === 'http:'
    ? 'http://' + location.hostname + ':3000/api'
    : location.protocol === 'https:' &&
        !location.hostname.endsWith('.github.io')
      ? '/api'
      : null;
export async function api(path, { method = 'GET', body, token, signal } = {}) {
  if (!base) throw Error('offline');
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort);
  const timer = setTimeout(abort, token ? 15000 : 5000);
  try {
    const res = await fetch(base + '/' + path, {
      signal: controller.signal,
      method,
      headers: {
        ...(token
          ? {
              Authorization: 'Bearer ' + token,
              'X-Site-Language': document.documentElement.lang.split('-')[0],
            }
          : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      redirect: 'error',
      credentials: 'omit',
    });
    if (!res.ok) throw Object.assign(Error('API'), { status: res.status });
    return await res.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
export async function allPublic(path, minimum) {
  const first = await api(path + '?limit=100');
  if (first.total < minimum || first.total > 10000) throw Error('Incomplete');
  const pages = await Promise.all(
    Array.from({ length: Math.ceil(first.total / 100) - 1 }, (_, i) =>
      api(path + '?limit=100&page=' + (i + 2)),
    ),
  );
  const rows = [first, ...pages].flatMap((p) => p.items);
  if (
    rows.length !== first.total ||
    new Set(rows.map((x) => x.id)).size !== first.total
  )
    throw Error('Incomplete');
  return rows;
}
