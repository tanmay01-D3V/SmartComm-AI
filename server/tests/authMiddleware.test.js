import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { verifyAccessCodeHandler } from '../src/middleware/authMiddleware.js';

function runVerification(nodeEnv) {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalAccessCode = process.env.ACCESS_CODE;
  let cookie;

  process.env.NODE_ENV = nodeEnv;
  process.env.ACCESS_CODE = 'local-test-access-code';

  try {
    verifyAccessCodeHandler(
      { body: { accessCode: 'local-test-access-code' } },
      {
        cookie: (_name, _token, options) => {
          cookie = options;
        },
        json: (body) => body,
      }
    );
  } finally {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
    if (originalAccessCode === undefined) delete process.env.ACCESS_CODE;
    else process.env.ACCESS_CODE = originalAccessCode;
  }

  return cookie;
}

describe('session cookie settings', () => {
  it('uses cross-site secure cookies in production', () => {
    const options = runVerification('production');
    assert.equal(options.httpOnly, true);
    assert.equal(options.secure, true);
    assert.equal(options.sameSite, 'none');
    assert.equal(options.path, '/api');
  });

  it('keeps local development cookies compatible with localhost', () => {
    const options = runVerification('development');
    assert.equal(options.secure, false);
    assert.equal(options.sameSite, 'lax');
  });
});
