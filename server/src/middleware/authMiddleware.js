import crypto from 'node:crypto';
import { getFirebaseAuth } from '../config/firebase.js';

const SESSION_COOKIE_NAME = 'smartcomm_session';
const sessions = new Map();

export function createSession() {
  const token = crypto.randomBytes(32).toString('hex');
  const ownerId = crypto.randomUUID();
  sessions.set(token, { ownerId, createdAt: Date.now() });
  return { token, ownerId };
}

function getSessionToken(req) {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return '';
  const prefix = `${SESSION_COOKIE_NAME}=`;
  const cookie = cookieHeader
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(prefix));
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : '';
}

function getBearerToken(req) {
  const header = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
  const [scheme, token] = header.split(' ');
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) return '';
  return token.trim();
}

function getSessionCookieOptions() {
  const secure = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    path: '/api',
  };
}

function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE_NAME, token, {
    ...getSessionCookieOptions(),
    maxAge: 12 * 60 * 60 * 1000,
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE_NAME, getSessionCookieOptions());
}

function safeCompare(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Verifies a Firebase ID token sent as `Authorization: Bearer <token>`.
 * Returns null when no bearer token is present, or throws a 401 on an invalid token.
 */
async function getFirebaseIdentity(req) {
  const idToken = getBearerToken(req);
  if (!idToken) return null;

  try {
    const decoded = await getFirebaseAuth().verifyIdToken(idToken);
    return {
      ownerId: decoded.uid,
      email: decoded.email ?? null,
      name: decoded.name ?? null,
      picture: decoded.picture ?? null,
      provider: 'firebase',
    };
  } catch (err) {
    if (err?.statusCode) throw err;
    const authError = new Error(
      'Your sign-in session is invalid or has expired. Please sign in again.'
    );
    authError.statusCode = 401;
    throw authError;
  }
}

/**
 * Accepts either a Firebase ID token (preferred) or the legacy department
 * access-code session cookie, then exposes `req.ownerId` for data scoping.
 */
export async function requireAuth(req, res, next) {
  try {
    const identity = await getFirebaseIdentity(req);
    if (identity) {
      req.ownerId = identity.ownerId;
      req.user = identity;
      return next();
    }
  } catch (err) {
    return res.status(err.statusCode || 401).json({ error: err.message });
  }

  const token = getSessionToken(req);
  const session = sessions.get(token);
  if (!session) {
    return res.status(401).json({
      error: 'Sign in required. Please sign in with Google to continue.',
    });
  }

  req.ownerId = session.ownerId;
  req.user = { ownerId: session.ownerId, provider: 'access-code' };
  return next();
}

// Backwards-compatible alias for code paths still referencing the old name.
export const requireAccessCode = requireAuth;

export function verifyAccessCodeHandler(req, res) {
  const configuredCode = process.env.ACCESS_CODE?.trim();
  if (!configuredCode) {
    return res.status(503).json({
      error:
        'Access-code fallback is disabled. Sign in with Google, or set ACCESS_CODE in server/.env.',
    });
  }

  const code = typeof req.body?.accessCode === 'string' ? req.body.accessCode.trim() : '';
  if (!code) {
    return res.status(400).json({ error: 'Please enter an access code.' });
  }

  if (!safeCompare(code, configuredCode)) {
    return res.status(403).json({ error: 'Invalid access code.' });
  }

  const { token } = createSession();
  setSessionCookie(res, token);
  return res.json({ authorized: true });
}

export function logoutHandler(req, res) {
  const token = getSessionToken(req);
  if (token) sessions.delete(token);
  clearSessionCookie(res);
  return res.json({ authorized: false });
}

export async function sessionStatusHandler(req, res) {
  try {
    const identity = await getFirebaseIdentity(req);
    if (identity) {
      return res.json({
        authorized: true,
        provider: 'firebase',
        user: {
          uid: identity.ownerId,
          email: identity.email,
          name: identity.name,
          picture: identity.picture,
        },
      });
    }
  } catch (err) {
    return res.status(err.statusCode || 401).json({
      authorized: false,
      error: err.message,
    });
  }

  const token = getSessionToken(req);
  if (!sessions.get(token)) {
    clearSessionCookie(res);
    return res.status(401).json({ authorized: false });
  }
  return res.json({ authorized: true, provider: 'access-code' });
}
