import assert from 'node:assert/strict';
import { apiBase } from '../js/api-origin.js';
import { notify, template } from '../backend/src/mail.js';
import { once } from 'node:events';
import { mountMember } from '../backend/src/member.js';
import { Order, TestDrive } from '../backend/src/models.js';
import { AccessoryOrder, ServiceBooking } from '../backend/src/simulations.js';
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

const memberReads = new Map();
mountMember(
  {
    get: (path, ...handlers) => memberReads.set(path, handlers.at(-1)),
    put() {},
    post() {},
    delete() {},
  },
  () => {},
  () => {},
);
for (const [path, Model] of [
  ['orders', Order],
  ['test-drives', TestDrive],
  ['service-bookings', ServiceBooking],
  ['accessory-orders', AccessoryOrder],
]) {
  const handler = memberReads.get('/api/' + path);
  const originalFind = Model.find;
  let reads = 0;
  let offset;
  Model.find = (filter, projection) => {
    reads++;
    assert.deepEqual(filter, { userUid: 'verified-test-uid' });
    assert.equal(projection, '-userUid -contact');
    const chain = {
      sort(value) {
        assert.deepEqual(value, { createdAt: -1, _id: -1 });
        return chain;
      },
      skip(value) {
        offset = value;
        return chain;
      },
      limit(value) {
        assert.equal(value, 50);
        return chain;
      },
      async lean() {
        return [];
      },
    };
    return chain;
  };
  const read = (query) =>
    handler(
      { query, firebaseUser: { uid: 'verified-test-uid' } },
      { json: (rows) => assert.deepEqual(rows, []) },
    );
  try {
    await read({ page: '1', path });
    assert.equal(offset, 0);
    await read({ page: '2', path });
    assert.equal(offset, 50);
    for (const query of [
      { page: ['1', '2'], path },
      { page: '0', path },
      { page: '10001', path },
      { page: '1', path, userUid: 'other' },
    ]) await assert.rejects(read(query), { httpStatus: 400 });
    delete process.env.VERCEL;
    await read({});
    assert.equal(offset, 0);
    await assert.rejects(read({ page: '1', path }), { httpStatus: 400 });
    assert.equal(reads, 3);
  } finally {
    process.env.VERCEL = '1';
    Model.find = originalFind;
  }
}
console.log('OK: four account lists handle Vercel rewrite metadata and preserve UID scope and pagination');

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
const sent = [];
const createTransport = () => ({
  async sendMail(message) {
    sent.push(message);
    return { accepted: [message.to.address] };
  },
});
process.env.MAIL_MODE = 'live';
const req = {
  firebaseUser: { email: 'unit@example.invalid', uid: 'unit' },
  get: () => 'de',
};
assert.equal(await notify(req, 'welcome', undefined, createTransport), 'unverified');
assert.equal(sent.length, 0);
req.firebaseUser.email_verified = true;
assert.equal(await notify(req, 'welcome', undefined, () => null), 'unconfigured');
assert.equal(await notify(req, 'welcome', undefined, createTransport), 'accepted');
assert.equal(sent.length, 1);
assert.equal(sent[0].to.address, req.firebaseUser.email);
assert.equal(sent[0].from.address, 'vinf21.notification@gmail.com');
assert.equal(sent[0].subject, template('welcome', 'de').subject);
assert.match(sent[0].messageId, /^<[a-f0-9]{64}@gmail\.com>$/);
for (const language of ['vi', 'en', 'fr', 'de']) {
  const messages = new Set();
  for (const event of [
    'welcome',
    ...['test-drives', 'orders', 'service-bookings', 'accessory-orders']
      .flatMap((event) => [event, event + '-cancel']),
  ]) {
    const item = event === 'welcome' ? undefined : { _id: 'abc' };
    const request = { ...req, get: () => language };
    assert.equal(await notify(request, event, item, createTransport), 'accepted');
    const message = sent.at(-1);
    assert.equal(message.to.address, req.firebaseUser.email);
    assert.deepEqual(
      { subject: message.subject, html: message.html, text: message.text },
      template(event, language, item),
    );
    messages.add(message.messageId);
  }
  assert.equal(messages.size, 9);
}
let attempts = 0;
assert.equal(await notify(req, 'orders', {}, () => ({
  async sendMail() {
    attempts++;
    throw Object.assign(new Error(), { code: 'ETIMEDOUT' });
  },
})), 'unknown');
assert.equal(attempts, 1);
console.log('OK: API routing, CORS, 401, invalid JSON, 36 templates, Gmail recipient and SMTP failure');

globalThis.location = pages;
globalThis.document = { documentElement: { lang: 'vi' } };
const { accountApi } = await import('../js/api.js');
const originalFetch = globalThis.fetch;
const refreshes = [];
const firebaseUser = {
  async getIdToken(refresh) {
    refreshes.push(refresh);
    return refresh ? 'fresh' : 'cached';
  },
};
try {
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://vinf21.vercel.app/api/auth/sync');
    assert.equal(options.method, 'POST');
    return options.headers.Authorization === 'Bearer fresh'
      ? Response.json({ synced: true })
      : Response.json({}, { status: 401 });
  };
  assert.deepEqual(
    await accountApi('auth/sync', { method: 'POST' }, firebaseUser, () => true),
    { synced: true },
  );
  assert.deepEqual(refreshes.splice(0), [false, true]);
  globalThis.fetch = async () => Response.json({}, { status: 503 });
  await assert.rejects(
    accountApi('orders', { method: 'POST' }, firebaseUser, () => true),
    { status: 503 },
  );
  assert.deepEqual(refreshes, [false]);
} finally {
  globalThis.fetch = originalFetch;
}
console.log('OK: authenticated API refreshes once on 401 and never retries a 503');
