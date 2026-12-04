import crypto from 'node:crypto';

function safeCompare(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Verifies the shared department access code from the `x-access-code` header.
 */
export function requireAccessCode(req, res, next) {
  const configuredCode = process.env.ACCESS_CODE?.trim();
  if (!configuredCode) {
    return res.status(503).json({
      error: 'Server access code is not configured. Set ACCESS_CODE in server/.env.',
    });
  }

  const providedCode = req.get('x-access-code')?.trim();
  if (!providedCode) {
    return res.status(401).json({
      error: 'Access code is required. Please enter the department access code.',
    });
  }

  if (!safeCompare(providedCode, configuredCode)) {
    return res.status(403).json({
      error: 'Invalid access code. Please check with your department administrator.',
    });
  }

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

  return res.json({ authorized: true });
}
