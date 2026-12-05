import { Router } from 'express';
import {
  ALLOWED_AUDIENCES,
  ALLOWED_FORMATS,
  ALLOWED_TONES,
} from '../services/promptBuilder.js';
import { generateCommunicationDraft } from '../services/geminiService.js';

const router = Router();

export function validateGenerateInput(body) {
  const fieldErrors = {};

  if (!ALLOWED_AUDIENCES.includes(body?.audience)) {
    fieldErrors.audience = 'Please select a valid target audience.';
  }
  if (!ALLOWED_FORMATS.includes(body?.format)) {
    fieldErrors.format = 'Please select a valid communication format.';
  }
  if (!ALLOWED_TONES.includes(body?.tone)) {
    fieldErrors.tone = 'Please select a valid tone.';
  }

  const purpose = typeof body?.purpose === 'string' ? body.purpose.trim() : '';
  if (!purpose) {
    fieldErrors.purpose = 'Communication purpose is required.';
  } else if (purpose.length > 200) {
    fieldErrors.purpose = 'Purpose must be 200 characters or fewer.';
  }

  const rawDetails =
    typeof body?.details === 'string'
      ? body.details
      : typeof body?.importantDetails === 'string'
        ? body.importantDetails
        : '';
  const details = rawDetails.trim();
  if (!details) {
    fieldErrors.details =
      'Please supply important details (names, dates, venues, deadlines, etc.).';
  } else if (details.length > 4000) {
    fieldErrors.details = 'Important details must be 4,000 characters or fewer.';
  }

  if (body?.dataProcessingConsent !== true) {
    fieldErrors.dataProcessingConsent =
      'Consent is required before sending details to the Gemini service.';
  }

  return {
    isValid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    cleaned: {
      audience: body?.audience,
      format: body?.format,
      tone: body?.tone,
      purpose,
      details,
      dataProcessingConsent: body?.dataProcessingConsent === true,
    },
  };
}

router.post('/', async (req, res, next) => {
  try {
    const { isValid, fieldErrors, cleaned } = validateGenerateInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        error: 'Please fix the highlighted input fields.',
        fieldErrors,
      });
    }

    const draft = await generateCommunicationDraft(cleaned);
    return res.json({
      subject: draft.subject,
      body: draft.body,
      metadata: {
        audience: cleaned.audience,
        format: cleaned.format,
        tone: cleaned.tone,
        purpose: cleaned.purpose,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
