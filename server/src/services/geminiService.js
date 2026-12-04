import { getGeminiClient, getGeminiModel } from '../config/gemini.js';
import { buildCommunicationPrompt } from './promptBuilder.js';

/**
 * Generates a communication draft using the Google Gemini API.
 * Returns { subject: string | null, body: string }.
 */
export async function generateCommunicationDraft(input) {
  const ai = getGeminiClient();
  const model = getGeminiModel();
  const { systemInstruction, userPrompt } = buildCommunicationPrompt(input);

  const response = await ai.models.generateContent({
    model,
    contents: userPrompt,
    config: {
      systemInstruction,
      temperature: 0.4,
      responseMimeType: 'application/json',
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    const err = new Error('AI service returned an empty response. Please try again.');
    err.statusCode = 502;
    throw err;
  }

  let parsed;
  try {
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '');
    parsed = JSON.parse(cleaned);
  } catch {
    // Fallback if model returns plain text instead of JSON
    return {
      subject: input.format === 'Short Message' ? null : input.purpose.trim(),
      body: rawText,
    };
  }

  const body = typeof parsed.body === 'string' ? parsed.body.trim() : '';
  if (!body) {
    const err = new Error('AI service returned an invalid draft format. Please try again.');
    err.statusCode = 502;
    throw err;
  }

  const subject =
    input.format === 'Short Message'
      ? null
      : typeof parsed.subject === 'string' && parsed.subject.trim()
        ? parsed.subject.trim()
        : input.purpose.trim();

  return { subject, body };
}
