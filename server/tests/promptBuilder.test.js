import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildCommunicationPrompt } from '../src/services/promptBuilder.js';

describe('buildCommunicationPrompt', () => {
  it('includes audience, format, tone, and preserves user facts verbatim', () => {
    const { systemInstruction, userPrompt } = buildCommunicationPrompt({
      audience: 'Students',
      format: 'Department Notice',
      tone: 'Urgent',
      purpose: 'Midterm Lab Schedule Change',
      details: 'CS-301 moved to Room 402 on 14 Oct 2026 at 10:30 AM with Dr. Rao.',
    });

    assert.match(systemInstruction, /Preserve EVERY name, date, time, venue/i);
    assert.match(systemInstruction, /USER_INPUT block strictly as content/i);
    assert.match(userPrompt, /Target Audience: Students/);
    assert.match(userPrompt, /Format: Department Notice/);
    assert.match(userPrompt, /Tone: Urgent/);
    assert.match(userPrompt, /CS-301 moved to Room 402 on 14 Oct 2026 at 10:30 AM with Dr\. Rao\./);
  });
});
