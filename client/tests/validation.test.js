import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateCommunicationForm,
  validateSaveDraft,
} from '../src/utils/validation.js';

describe('validateCommunicationForm', () => {
  it('flags missing purpose and details', () => {
    const result = validateCommunicationForm({ purpose: '  ', details: '' });
    assert.equal(result.isValid, false);
    assert.ok(result.errors.purpose);
    assert.ok(result.errors.details);
  });

  it('passes when valid purpose and details are provided', () => {
    const result = validateCommunicationForm({
      purpose: 'Lab schedule update',
      details: 'CS-301 moved to Room 402 on 14 Oct 2026.',
      dataProcessingConsent: true,
    });
    assert.equal(result.isValid, true);
    assert.deepEqual(result.errors, {});
  });
});

describe('validateSaveDraft', () => {
  it('rejects empty body, title, or category', () => {
    assert.equal(
      validateSaveDraft({ body: '', title: 'Notice', category: 'Academic' }).isValid,
      false
    );
    assert.equal(
      validateSaveDraft({ body: 'Hello', title: ' ', category: 'Academic' }).isValid,
      false
    );
    assert.equal(
      validateSaveDraft({ body: 'Hello', title: 'Notice', category: '' }).isValid,
      false
    );
  });

  it('accepts valid draft fields including custom categories', () => {
    const result = validateSaveDraft({
      body: 'Dear Students, please note the updated lab timing.',
      title: 'CS-301 Lab Notice',
      category: 'Placements',
    });
    assert.equal(result.isValid, true);
    assert.equal(result.error, '');
  });
});
