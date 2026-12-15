import { mountSimulations } from './simulations.js';
import { mountLibrary } from './library.js';
import { accountLimit, limit } from './limits.js';
import { preferences } from './users.js';
import { mountBooking } from './booking.js';
import { mountMember } from './member.js';
import { mountCatalog } from './catalog.js';
import { mountChatbotApi } from './chatbot.js';
import './env.js';
import express from 'express';
import mongoose from 'mongoose';
import { connectDatabase } from './db.js';
import { requireFirebaseUser } from './auth.js';
import { getProfile, syncProfile } from './users.js';

const app = express();
app.disable('x-powered-by');
const localOrigins = ['http://localhost:5500', 'http://127.0.0.1:5500'];
const allowedOrigins = new Set(
  (
    process.env.API_ALLOWED_ORIGINS ??
    (process.env.VERCEL === '1'
      ? 'https://datn19.github.io'
      : localOrigins.join(','))
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
);
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  res.set('X-Content-Type-Options', 'nosniff');
  next();
});
app.use('/api', (req, res, next) => {
  res.vary('Origin');
  const origin = req.get('origin');
  const same =
    process.env.VERCEL === '1' && origin === 'https://' + req.get('host');
  if (origin && !same && !allowedOrigins.has(origin))
    return res.sendStatus(403);
  if (origin && (allowedOrigins.has(origin) || same)) {
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.set(
      'Access-Control-Allow-Headers',
      'Authorization, Content-Type, X-Site-Language',
    );
  }
  if (req.method === 'OPTIONS')
    return res.sendStatus(allowedOrigins.has(origin) || same ? 204 : 403);
  next();
});
app.use('/api', limit('api', 240));

async function requireDatabase(_req, res, next) {
  try {
    await connectDatabase();
    next();
  } catch {
    res.status(503).json({ status: 'degraded', database: 'disconnected' });
  }
}

mountCatalog(app, requireDatabase);
app.use('/api', express.json({ limit: '8kb' }));
app.put(
  '/api/users/preferences',
  requireFirebaseUser,
  requireDatabase,
  preferences,
);
mountMember(app, requireFirebaseUser, requireDatabase);
mountBooking(app, requireFirebaseUser, requireDatabase);
mountLibrary(app, requireFirebaseUser, requireDatabase);
mountSimulations(app, requireFirebaseUser, requireDatabase);
mountChatbotApi(app);
app.get('/api/health', requireDatabase, async (_req, res) => {
  const database =
    mongoose.connection.readyState === 1 &&
    (await mongoose.connection.db.command({ ping: 1 }).then(
      () => true,
      () => false,
    ));
  res.status(database ? 200 : 503).json({
    status: database ? 'ok' : 'degraded',
    database: database ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/auth/check', requireFirebaseUser, (req, res) => {
  res.json({ uid: req.firebaseUser.uid, authenticated: true });
});

app.get('/api/users/me', requireFirebaseUser, requireDatabase, getProfile);
app.post('/api/auth/sync', requireFirebaseUser, requireDatabase, accountLimit('profile-sync', 20), syncProfile);

app.use((error, _req, res, _next) => {
  if (error.status === 400 || error.status === 413)
    return res.status(error.status).json({ error: 'Invalid input' });
  if (error.httpStatus)
    return res
      .status(error.httpStatus)
      .json({ error: 'Invalid request or unavailable resource.' });
  const unavailable = /^Mongo(?:Network|ServerSelection|NotConnected)/.test(
    error.name,
  );
  res
    .status(unavailable ? 503 : 500)
    .json({ error: 'Profile service unavailable.' });
});

let starting;
export async function startServer() {
  if (starting) return starting;
  const port = Number(process.env.PORT) || 3000;
  starting = new Promise((resolve, reject) => {
    const server = app.listen(port, process.env.HOST || '127.0.0.1');
    server.once('error', reject);
    server.once('listening', () => {
      process.stdout.write(`Backend listening on port ${port}.\n`);
      resolve(server);
      Promise.resolve()
        .then(connectDatabase)
        .catch((error) => {

          process.stderr.write(
            `MongoDB connection unavailable (${error.name || 'Error'}). Health check will report disconnected.\n`,
          );
        });
    });
  }).catch((error) => {
    process.stderr.write(
      `Backend startup failed (${error.code === 'EADDRINUSE' ? 'EADDRINUSE' : 'Error'}). Check the port configuration.\n`,
    );
    starting = undefined;
    throw error;
  });
  return starting;
}

if (process.env.VERCEL !== '1' && process.env.NODE_ENV !== 'test') {
  startServer().catch(() => {
    process.exitCode = 1;
  });
}

export default app;
