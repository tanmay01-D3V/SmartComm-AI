import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  mapFirestoreError,
  PREDEFINED_CATEGORIES,
} from '../src/services/draftService.js';
import { validateDraftPayload } from '../src/routes/draftRoutes.js';

describe('PREDEFINED_CATEGORIES', () => {
  it('includes the six department communication categories', () => {
    assert.deepEqual(PREDEFINED_CATEGORIES, [
      'Leave Requests',
      'Event Invitations',
      'Reminders',
      'Official Updates',
      'Parent Communication',
      'External Communication',
    ]);
  });
});

describe('validateDraftPayload', () => {
  it('rejects missing title, category, or body on creation', () => {
    const res = validateDraftPayload({ title: '', category: '', body: '  ' }, false);
    assert.equal(res.isValid, false);
    assert.ok(res.fieldErrors.title);
    assert.ok(res.fieldErrors.category);
    assert.ok(res.fieldErrors.body);
  });

  it('accepts valid full draft payload including custom category', () => {
    const res = validateDraftPayload(
      {
        title: 'Midterm Lab Update',
        category: 'Departmental Labs',
        subject: 'Updated CS-301 Lab Timing',
        body: 'Dear Students, lab is moved to Room 402.',
        audience: 'Students',
        purpose: 'Schedule update',
        tone: 'Formal',
        format: 'Formal Email',
      },
      false
    );
    assert.equal(res.isValid, true);
    assert.equal(res.cleaned.category, 'Departmental Labs');
    assert.equal(res.cleaned.subject, 'Updated CS-301 Lab Timing');
  });
});

describe('mapFirestoreError', () => {
  it('maps gRPC code 7 PERMISSION_DENIED to 503 actionable error', () => {
    const mapped = mapFirestoreError({
      code: 7,
      message: '7 PERMISSION_DENIED: Cloud Firestore API has not been used',
    });
    assert.equal(mapped.statusCode, 503);
    assert.match(mapped.message, /Cloud Firestore API is not enabled/i);
  });

  it('maps gRPC code 14 UNAVAILABLE to 503', () => {
    const mapped = mapFirestoreError({ code: 14, message: 'UNAVAILABLE' });
    assert.equal(mapped.statusCode, 503);
  });
});
