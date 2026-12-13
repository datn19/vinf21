import assert from 'node:assert/strict';
import { apiBase } from '../js/api-origin.js';
import { notify, template } from '../backend/src/mail.js';
import { once } from 'node:events';
const pages = new URL('https://datn19.github.io/vinf21/');
assert.equal(apiBase(pages, ''), null);
for (const bad of [
  'http://localhost:3000',
  'https://127.0.0.1',
  'https://example.org/path',
  'https://user@example.org',
])
  assert.equal(apiBase(pages, bad), null);
assert.equal(apiBase(pages, 'https://example.org'), 'https://example.org/api');
assert.equal(apiBase(new URL('https://example.org')), '/api');
for (const host of ['127.0.0.1', 'localhost'])
  assert.equal(
    apiBase(new URL('http://' + host + ':5500')),
    'http://' + host + ':3000/api',
  );
process.env.NODE_ENV = 'test';
process.env.VERCEL = '1';
process.env.API_ALLOWED_ORIGINS =
  'https://datn19.github.io,http://localhost:5500,http://127.0.0.1:5500';
const { default: app } = await import('../api/index.mjs');
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
try {
  const base = 'http://127.0.0.1:' + server.address().port + '/api/';
  for (const origin of [
    ...process.env.API_ALLOWED_ORIGINS.split(','),
    'https://datn19.github.io.example.org',
    'https://' + new URL(base).host,
  ]) {
    const res = await fetch(base + 'auth/sync', {
      method: 'OPTIONS',
      headers: {
        Origin: origin,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers':
          'authorization,content-type,x-site-language',
      },
    });
    assert.equal(res.status, origin.endsWith('example.org') ? 403 : 204);
    if (res.ok) {
      assert.equal(res.headers.get('access-control-allow-origin'), origin);
      assert.match(
        res.headers.get('access-control-allow-headers'),
        /Authorization/,
      );
    }
  }
  for (const [method, route] of [
    ['POST', 'auth/sync'],
    ['GET', 'auth/check'],
    ['GET', 'users/me'],
    ['PUT', 'users/preferences'],
    ['GET', 'history'],
    ['GET', 'favorites'],
    ['PUT', 'history/vf3'],
    ['PUT', 'favorites/vf3'],
    ...[
      'orders',
      'service-bookings',
      'test-drives',
      'accessory-orders',
      'saved-comparisons',
      'saved-estimates',
    ].flatMap((p) => [
      ['POST', p],
      ['GET', p],
      ['GET', p + '/abc'],
      p.startsWith('saved-')
        ? ['PUT', p + '/abc']
        : ['POST', p + '/abc/cancel'],
    ]),
  ]) {
    for (const headers of [
      {},
      { Authorization: 'Bearer invalid.invalid.invalid' },
    ])
      assert.equal(
        (await fetch(base + route, { method, headers })).status,
        401,
        route,
      );
  }
  assert.equal(
    (
      await fetch(base + 'auth/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{',
      })
    ).status,
    400,
  );
} finally {
  server.close();
}
for (const language of ['vi', 'en', 'fr', 'de']) {
  const subjects = new Set();
  for (const event of [
    'welcome',
    ...[
      'test-drives',
      'orders',
      'service-bookings',
      'accessory-orders',
    ].flatMap((x) => [x, x + '-cancel']),
  ]) {
    const result = template(event, language, {
      vehicleSnapshot: { name: '<script>', service: 'maintenance' },
      status: 'pending',
    });
    assert.ok(result.subject);
    assert.ok(result.html.includes('&lt;script&gt;'));
    subjects.add(result.subject);
  }
  assert.equal(subjects.size, 9);
}
// Isolated transport test, no delivery or DB writes.
const keys = [];
global.fetch = async (_, init) => {
  keys.push(init.headers['Idempotency-Key']);
  return keys.length === 1
    ? Response.json({}, { status: 503 })
    : Response.json({ id: 'ok' });
};
Object.assign(process.env, {
  MAIL_MODE: 'live',
  MAIL_FROM: 'unit@example.invalid',
  RESEND_API_KEY: 'unused',
});
const req = {
  firebaseUser: { email: 'unit@example.invalid', uid: 'unit' },
  get: () => 'vi',
};
assert.equal(await notify(req, 'welcome'), 'unverified');
req.firebaseUser.email_verified = true;
assert.equal(await notify(req, 'welcome'), 'accepted');
assert.equal(keys.length, 2);
assert.equal(keys[0], keys[1]);
global.fetch = async () =>
  Response.json({ name: 'validation_error' }, { status: 403 });
assert.equal(await notify(req, 'welcome'), 'forbidden');
console.log(
  'OK: API routing, preflight, 401, invalid JSON, 36 templates, isolated mail retry and 403',
);
