import crypto from 'node:crypto';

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
 * Requires a valid session created after the shared department access code is verified.
 */
export function requireAccessCode(req, res, next) {
  const configuredCode = process.env.ACCESS_CODE?.trim();
  if (!configuredCode) {
    return res.status(503).json({
      error: 'Server access code is not configured. Set ACCESS_CODE in server/.env.',
    });
  }

  const token = getSessionToken(req);
  const session = sessions.get(token);
  if (!session) {
    return res.status(401).json({
      error: 'Authentication session is missing or expired. Please unlock the workspace again.',
    });
  }

  req.ownerId = session.ownerId;
  return next();
}

export function verifyAccessCodeHandler(req, res) {
  const configuredCode = process.env.ACCESS_CODE?.trim();
  if (!configuredCode) {
    return res.status(503).json({
      error: 'Server access code is not configured. Set ACCESS_CODE in server/.env.',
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

export function sessionStatusHandler(req, res) {
  const token = getSessionToken(req);
  if (!sessions.get(token)) {
    clearSessionCookie(res);
    return res.status(401).json({ authorized: false });
  }
  return res.json({ authorized: true });
}
