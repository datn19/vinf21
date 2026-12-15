import './env.js';
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const projectId = (process.env.FIREBASE_PROJECT_ID || 'vinf21-9fd1e').trim();
const hasServiceAccount = Boolean(
  process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
    process.env.FIREBASE_PRIVATE_KEY?.trim(),
);
const checkRevoked =
  hasServiceAccount &&
  (process.env.FIREBASE_CHECK_REVOKED === 'true' ||
    process.env.VERCEL_ENV === 'production');
let verifier;
let publicVerifier;

function parsePrivateKey(raw) {
  let key = String(raw || '').trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1).trim();
  }
  return key.replace(/\\r\\n/g, '\n').replace(/\\n/g, '\n').replace(/\r\n/g, '\n');
}

function getPublicVerifier() {
  if (publicVerifier) return publicVerifier;
  publicVerifier = getAuth(initializeApp({ projectId }, 'vinf21-api-public'));
  return publicVerifier;
}

function getVerifier() {
  if (process.env.FIREBASE_AUTH_EMULATOR_HOST)
    throw new Error('Unexpected Auth emulator.');
  if (verifier) return verifier;
  const options = { projectId };
  if (checkRevoked) {
    try {
      options.credential = cert({
        projectId,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL.trim(),
        privateKey: parsePrivateKey(process.env.FIREBASE_PRIVATE_KEY),
      });
    } catch (err) {
      console.warn('Firebase service account key invalid, falling back to public cert verification:', err.message);
      verifier = getPublicVerifier();
      return verifier;
    }
  }
  verifier = getAuth(initializeApp(options, 'vinf21-api'));
  return verifier;
}

const invalidTokenErrors = new Set([
  'auth/argument-error',
  'auth/invalid-id-token',
  'auth/id-token-expired',
  'auth/id-token-revoked',
  'auth/user-disabled',
  'auth/user-not-found',
]);

export async function requireFirebaseUser(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const token = req
    .get('authorization')
    ?.match(/^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/i)?.[1];
  if (!token || token.length > 8192) {
    return res.status(401).json({ error: 'A Firebase ID token is required.' });
  }
  try {
    const activeVerifier = getVerifier();
    const useRevoked = checkRevoked && activeVerifier !== publicVerifier;
    let claims;
    try {
      claims = await activeVerifier.verifyIdToken(token, useRevoked);
    } catch (err) {
      if (
        useRevoked &&
        !invalidTokenErrors.has(err?.code) &&
        ['app/invalid-credential', 'auth/insufficient-permission', 'auth/internal-error'].includes(err?.code)
      ) {
        console.warn('Firebase revocation check unavailable, verifying JWT signature only:', err.code);
        claims = await getPublicVerifier().verifyIdToken(token, false);
      } else {
        throw err;
      }
    }
    const now = Math.floor(Date.now() / 1000);
    if (
      !Number.isInteger(claims.auth_time) ||
      claims.auth_time <= 0 ||
      claims.auth_time > now ||
      !Number.isInteger(claims.iat) ||
      claims.iat > now ||
      !Number.isInteger(claims.exp) ||
      claims.exp <= now
    ) {
      return res.status(401).json({ error: 'Invalid token timestamps.' });
    }
    if (
      !['google.com', 'password'].includes(claims.firebase?.sign_in_provider)
    ) {
      return res.status(403).json({ error: 'Unsupported sign-in provider.' });
    }
    req.firebaseUser = claims;
    return next();
  } catch (error) {
    const invalid = invalidTokenErrors.has(error.code);
    if (!invalid) {
      const code = error?.code;
      const diagnostic = [
        'app/invalid-credential',
        'auth/insufficient-permission',
        'auth/internal-error',
        'auth/project-not-found',
        'app/network-error',
        'app/network-timeout',
      ].includes(code) ? code : 'unavailable';
      console.warn('Firebase token verification failed', diagnostic);
    }
    return res.status(invalid ? 401 : 503).json({
      error: invalid
        ? 'Invalid or expired token.'
        : 'Authentication unavailable.',
    });
  }
}
