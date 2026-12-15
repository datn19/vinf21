import './env.js';
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const projectId = process.env.FIREBASE_PROJECT_ID || 'vinf21-9fd1e';
const checkRevoked = process.env.FIREBASE_CHECK_REVOKED === 'true' || process.env.VERCEL_ENV === 'production';
let verifier;

function getVerifier() {

  if (process.env.FIREBASE_AUTH_EMULATOR_HOST)
    throw new Error('Unexpected Auth emulator.');
  if (verifier) return verifier;
  const options = { projectId };
  if (
    checkRevoked &&
    (process.env.FIREBASE_CLIENT_EMAIL || process.env.FIREBASE_PRIVATE_KEY)
  ) {
    options.credential = cert({
      projectId,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    });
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
    const claims = await getVerifier().verifyIdToken(token, checkRevoked);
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
      console.warn(
  'Firebase token verification failed',
  diagnostic,
  String(error?.message || '').replace(/-----BEGIN PRIVATE KEY-----[\s\S]*?-----END PRIVATE KEY-----/g, '[REDACTED]')
);
    }
    return res.status(invalid ? 401 : 503).json({
      error: invalid
        ? 'Invalid or expired token.'
        : 'Authentication unavailable.',
    });
  }
}
