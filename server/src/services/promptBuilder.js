import {
  ALLOWED_AUDIENCES,
  ALLOWED_FORMATS,
  ALLOWED_TONES,
  AUDIENCE_CONTEXT,
  CONSTRAINTS_LIST,
  OUTPUT_FORMAT_TEMPLATES,
  ROLE_TEMPLATE,
  selectPromptExample,
  TONE_GUIDANCE,
} from './promptTemplates.js';

export { ALLOWED_AUDIENCES, ALLOWED_FORMATS, ALLOWED_TONES };

/**
 * Builds an explicit 6-element structured prompt for Gemini:
 * 1. ROLE, 2. CONTEXT, 3. TASK, 4. CONSTRAINTS, 5. EXAMPLES, 6. OUTPUT FORMAT.
 */
export function buildCommunicationPrompt({
  audience,
  purpose,
  details,
  tone,
  format,
}) {
  const cleanPurpose = purpose.trim();
  const cleanDetails = details.trim();
  const example = selectPromptExample(format, cleanPurpose);
  const outputInstruction =
    OUTPUT_FORMAT_TEMPLATES[format] || OUTPUT_FORMAT_TEMPLATES['Formal Email'];

  const systemInstruction = [
    '1. ROLE',
    ROLE_TEMPLATE,
    '',
    '4. CONSTRAINTS',
    ...CONSTRAINTS_LIST.map((rule, idx) => `${idx + 1}. ${rule}`),
    '',
    '6. OUTPUT FORMAT',
    outputInstruction,
    'Do not wrap JSON in markdown code fences.',
  ].join('\n');

  const userPrompt = [
    '2. CONTEXT',
    `- Institution Unit: College Department`,
    `- Recipient / Audience: ${audience}`,
    `- Audience Guidance: ${AUDIENCE_CONTEXT[audience]}`,
    `- Situation / Purpose: ${cleanPurpose}`,
    '',
    '3. TASK',
    `Generate a ${format} for ${audience} using a ${tone} tone (${TONE_GUIDANCE[tone]}).`,
    '',
    'USER_INPUT_START',
    `Purpose: ${cleanPurpose}`,
    `Important Details:\n${cleanDetails}`,
    'USER_INPUT_END',
    '',
    '5. EXAMPLES',
    `Example Input: ${example.input}`,
    `Example Output: ${JSON.stringify(example.output)}`,
  ].join('\n');

  return { systemInstruction, userPrompt };
}
