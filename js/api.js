import { apiBase } from './api-origin.js';
const base = apiBase(location);
export async function api(path, { method = 'GET', body, token, signal } = {}) {
  if (!base)
    throw Object.assign(Error('API not configured'), {
      code: 'api/unconfigured',
    });
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort);
  const timer = setTimeout(abort, token ? 24000 : 12000);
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

export async function accountApi(path, options, user, isCurrent) {
  async function request(refresh) {
    const token = await user.getIdToken(refresh);
    if (!isCurrent() || options.signal?.aborted) throw Error('session');
    return api(path, { ...options, token });
  }

  try {
    return await request(false);
  } catch (error) {
    if (error.status !== 401 || !isCurrent() || options.signal?.aborted)
      throw error;
    return request(true);
  }
}

export async function readLocations(path, signal) {
  try {
    return await api(path, { signal });
  } catch (error) {
    const transient = error instanceof TypeError || error.name === 'AbortError' ||
      [502, 503, 504].includes(error.status);
    if (signal.aborted || !transient) throw error;
    await new Promise((resolve) => setTimeout(resolve, 350));
    signal.throwIfAborted();
    return api(path, { signal });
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
