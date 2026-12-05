import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildCommunicationPrompt } from '../src/services/promptBuilder.js';
import { selectPromptExample } from '../src/services/promptTemplates.js';
import { validateGenerateInput } from '../src/routes/generateRoutes.js';
import { mapProviderError } from '../src/services/geminiService.js';

describe('buildCommunicationPrompt (6-element structure)', () => {
  it('includes all six required prompt elements and preserves supplied facts', () => {
    const { systemInstruction, userPrompt } = buildCommunicationPrompt({
      audience: 'Students',
      format: 'Department Notice',
      tone: 'Urgent',
      purpose: 'Midterm Lab Schedule Change',
      details: 'CS-301 moved to Room 402 on 14 Oct 2026 at 10:30 AM with Dr. Rao.',
    });

    const combined = `${systemInstruction}\n${userPrompt}`;
    assert.match(combined, /1\. ROLE/);
    assert.match(combined, /2\. CONTEXT/);
    assert.match(combined, /3\. TASK/);
    assert.match(combined, /4\. CONSTRAINTS/);
    assert.match(combined, /5\. EXAMPLES/);
    assert.match(combined, /6\. OUTPUT FORMAT/);

    assert.match(systemInstruction, /Preserve EVERY supplied name, date, time, venue/i);
    assert.match(systemInstruction, /Never state or imply that the communication has already been sent/i);
    assert.match(userPrompt, /Recipient \/ Audience: Students/);
    assert.match(userPrompt, /Generate a Department Notice for Students using a Urgent tone/);
    assert.match(userPrompt, /CS-301 moved to Room 402 on 14 Oct 2026 at 10:30 AM with Dr\. Rao\./);
  });

  it('selects event example for seminar Formal Email and null-subject output for Short Message', () => {
    const eventExample = selectPromptExample('Formal Email', 'Guest Seminar Invitation');
    assert.match(eventExample.output.subject, /Guest Lecture/i);

    const { systemInstruction } = buildCommunicationPrompt({
      audience: 'Students',
      format: 'Short Message',
      tone: 'Concise',
      purpose: 'Class update',
      details: 'Room changed to 204',
    });
    assert.match(systemInstruction, /"subject": null/);
  });
});

describe('validateGenerateInput', () => {
  it('accepts details or importantDetails alias and rejects missing fields', () => {
    const invalid = validateGenerateInput({ audience: 'Invalid', purpose: '', details: '' });
    assert.equal(invalid.isValid, false);
    assert.ok(invalid.fieldErrors.audience);
    assert.ok(invalid.fieldErrors.format);
    assert.ok(invalid.fieldErrors.tone);
    assert.ok(invalid.fieldErrors.purpose);
    assert.ok(invalid.fieldErrors.details);

    const validWithAlias = validateGenerateInput({
      audience: 'Students',
      format: 'Reminder',
      tone: 'Formal',
      purpose: 'Assignment deadline',
      importantDetails: 'Submit by Friday 5 PM',
      dataProcessingConsent: true,
    });
    assert.equal(validWithAlias.isValid, true);
    assert.equal(validWithAlias.cleaned.details, 'Submit by Friday 5 PM');
  });

  it('requires explicit Gemini processing consent', () => {
    const invalid = validateGenerateInput({
      audience: 'Students',
      format: 'Formal Email',
      tone: 'Formal',
      purpose: 'Leave request',
      details: 'Student requests leave.',
      dataProcessingConsent: false,
    });
    assert.equal(invalid.isValid, false);
    assert.ok(invalid.fieldErrors.dataProcessingConsent);
  });
});

describe('five-scenario prompt review', () => {
  const scenarios = [
    ['Student/faculty leave request', 'Faculty Members', 'Formal Email', 'Formal', 'Leave Request for Arjun', 'Arjun Mehta requests medical leave on 12 Dec 2026.'],
    ['College event invitation', 'External Organisations', 'Formal Email', 'Polite & Supportive', 'AI Seminar Invitation', 'Invite Prof. Neha Rao to deliver a seminar on 20 Nov 2026 at 2 PM in the Main Auditorium.'],
    ['Assignment submission reminder', 'Students', 'Reminder', 'Urgent', 'Assignment Deadline Reminder', 'CS-301 report due 18 Dec 2026 at 5 PM through the LMS.'],
    ['Official department update', 'Students', 'Department Notice', 'Formal', 'Department Office Hours Update', 'Department office will operate from Room 108 on 8 Dec 2026.'],
    ['Parent-teacher meeting invitation', 'Parents/Guardians', 'Formal Email', 'Polite & Supportive', 'Parent-Teacher Meeting Invitation', 'Meeting for CS-301 guardians on 22 Nov 2026 at 10 AM in Seminar Hall.'],
  ];

  for (const [name, audience, format, tone, purpose, details] of scenarios) {
    it(`preserves supplied facts for ${name}`, () => {
      const prompt = buildCommunicationPrompt({ audience, format, tone, purpose, details });
      const combined = `${prompt.systemInstruction}\n${prompt.userPrompt}`;
      assert.match(combined, /NEVER invent or assume missing dates, names, policies, approvals, or contact details/);
      assert.ok(combined.includes(details));
      assert.ok(combined.includes(purpose));
      assert.ok(combined.includes(format));
      assert.ok(combined.includes(tone));
    });
  }
});

describe('mapProviderError', () => {
  it('maps model/configuration errors without exposing raw provider messages', () => {
    const mapped = mapProviderError({
      status: 400,
      code: 'INVALID_ARGUMENT',
      message: 'Sensitive provider details must not be logged to the client.',
    });
    assert.equal(mapped.statusCode, 502);
    assert.match(mapped.message, /configured model/i);
    assert.equal(mapped.providerStatus, '400');
    assert.equal(mapped.providerCode, 'INVALID_ARGUMENT');
    assert.doesNotMatch(mapped.message, /Sensitive provider details/);
  });

  it('keeps unrecognized provider diagnostics restricted to safe codes', () => {
    const mapped = mapProviderError({
      status: 'UNKNOWN',
      code: 'unsafe code with details',
      message: 'Underlying error contains request data.',
    });
    assert.equal(mapped.statusCode, 502);
    assert.equal(mapped.providerStatus, 'UNKNOWN');
    assert.equal(mapped.providerCode, undefined);
  });
});
