// Public HTTPS origin only. Set after approving and verifying the Vercel deployment.
export const pagesBackend = 'https://vinf21.vercel.app';

export function apiBase({ hostname, protocol }, backend = pagesBackend) {
  if (protocol === 'http:' && ['localhost', '127.0.0.1'].includes(hostname))
    return 'http://' + hostname + ':3000/api';
  if (protocol !== 'https:') return null;
  if (!hostname.endsWith('.github.io')) return '/api';
  if (hostname !== 'datn19.github.io' || !backend) return null;
  try {
    const url = new URL(backend);
    if (
      url.protocol === 'https:' &&
      url.origin === backend &&
      url.hostname.includes('.') &&
      !/^(?:127\.|0\.)|(?:^|\.)localhost$|\.github\.io$/.test(url.hostname)
    )
      return url.origin + '/api';
  } catch {}
  return null;
}
