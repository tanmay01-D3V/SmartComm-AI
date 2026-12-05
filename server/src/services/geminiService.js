import { getGeminiClient, getGeminiModel } from '../config/gemini.js';
import { buildCommunicationPrompt } from './promptBuilder.js';

const DEFAULT_TIMEOUT_MS = 25000;

function getTimeoutMs() {
  const parsed = Number(process.env.GEMINI_TIMEOUT_MS);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_TIMEOUT_MS;
}

function safeDiagnostic(value) {
  const text = String(value ?? '');
  return /^[A-Za-z0-9_.-]{1,40}$/.test(text) ? text : undefined;
}

export function mapProviderError(error) {
  if (error.statusCode === 504 && /timed out/i.test(error.message || '')) {
    return error;
  }

  const status = error.status || error.statusCode || error.code;
  const numericStatus = Number(status);
  const msg = String(error.message || '').toLowerCase();

  if (numericStatus === 429 || msg.includes('rate limit') || msg.includes('quota')) {
    const err = new Error(
      'AI service rate limit reached. Please wait a moment and try again.'
    );
    err.statusCode = 429;
    return addProviderDiagnostics(err, error, status);
  }

  if (
    numericStatus === 401 ||
    numericStatus === 403 ||
    msg.includes('api key') ||
    msg.includes('unauthenticated')
  ) {
    const err = new Error(
      'AI service authentication failed. Please verify the server GEMINI_API_KEY configuration.'
    );
    err.statusCode = 502;
    return addProviderDiagnostics(err, error, status);
  }

  if (
    numericStatus === 503 ||
    msg.includes('unavailable') ||
    msg.includes('overloaded')
  ) {
    const err = new Error(
      'AI service is temporarily unavailable. Please try again shortly.'
    );
    err.statusCode = 503;
    return addProviderDiagnostics(err, error, status);
  }

  if (
    numericStatus === 400 ||
    numericStatus === 404 ||
    msg.includes('invalid model') ||
    msg.includes('invalid argument') ||
    msg.includes('not found')
  ) {
    const err = new Error(
      'Gemini rejected the request. Verify the configured model and its availability for this API key.'
    );
    err.statusCode = 502;
    return addProviderDiagnostics(err, error, status);
  }

  const err = new Error('Failed to generate draft from AI service. Please try again.');
  err.statusCode = 502;
  return addProviderDiagnostics(err, error, status);
}

function addProviderDiagnostics(mappedError, originalError, status) {
  mappedError.providerStatus = safeDiagnostic(status);
  mappedError.providerCode = safeDiagnostic(originalError.code);
  return mappedError;
}

/**
 * Generates a communication draft using the Google Gemini API.
 * Enforces a request timeout and maps provider errors safely.
 * Returns { subject: string | null, body: string }.
 */
export async function generateCommunicationDraft(input) {
  const ai = getGeminiClient();
  const model = getGeminiModel();
  const { systemInstruction, userPrompt } = buildCommunicationPrompt(input);
  const timeoutMs = getTimeoutMs();

  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      const err = new Error(
        'AI generation timed out. Please try again with a shorter request.'
      );
      err.statusCode = 504;
      reject(err);
    }, timeoutMs);
  });

  let response;
  try {
    response = await Promise.race([
      ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          systemInstruction,
          temperature: 0.4,
          responseMimeType: 'application/json',
        },
      }),
      timeoutPromise,
    ]);
  } catch (error) {
    throw mapProviderError(error);
  } finally {
    clearTimeout(timeoutId);
  }

  const rawText = response?.text?.trim();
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
    const err = new Error('AI service returned an invalid draft format. Please try again.');
    err.statusCode = 502;
    throw err;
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
        : null;

  return { subject, body };
}
