import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createSession,
  requireAuth,
  verifyAccessCodeHandler,
} from '../src/middleware/authMiddleware.js';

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

function createMockResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

describe('requireAuth middleware', () => {
  it('rejects requests with neither a Firebase token nor an access-code session', async () => {
    const req = { headers: {} };
    const res = createMockResponse();
    let nextCalled = false;

    await requireAuth(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
    assert.equal(req.ownerId, undefined);
  });

  it('accepts a valid legacy access-code session as a fallback', async () => {
    const { token, ownerId } = createSession();
    const req = {
      headers: { cookie: `smartcomm_session=${token}` },
    };
    const res = createMockResponse();
    let nextCalled = false;

    await requireAuth(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.ownerId, ownerId);
    assert.equal(req.user.provider, 'access-code');
    assert.equal(res.statusCode, 200);
  });
});
