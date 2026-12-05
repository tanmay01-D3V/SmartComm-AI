import { Router } from 'express';
import {
  createDraft,
  deleteDraft,
  getDraftById,
  listDrafts,
  PREDEFINED_CATEGORIES,
  updateDraft,
} from '../services/draftService.js';

const router = Router();

export function validateDraftPayload(body, isPartial = false) {
  const fieldErrors = {};
  const cleaned = {};

  if (!isPartial || body?.title !== undefined) {
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    if (!title) {
      fieldErrors.title = 'Draft title is required.';
    } else if (title.length > 120) {
      fieldErrors.title = 'Draft title must be 120 characters or fewer.';
    } else {
      cleaned.title = title;
    }
  }

  if (!isPartial || body?.category !== undefined) {
    const category = typeof body?.category === 'string' ? body.category.trim() : '';
    if (!category) {
      fieldErrors.category = 'Category is required.';
    } else if (category.length > 40) {
      fieldErrors.category = 'Category name must be 40 characters or fewer.';
    } else {
      cleaned.category = category;
    }
  }

  if (!isPartial || body?.body !== undefined) {
    const draftBody = typeof body?.body === 'string' ? body.body.trim() : '';
    if (!draftBody) {
      fieldErrors.body = 'Draft body cannot be empty.';
    } else if (draftBody.length > 10000) {
      fieldErrors.body = 'Draft body must be 10,000 characters or fewer.';
    } else {
      cleaned.body = draftBody;
    }
  }

  if (body?.subject !== undefined) {
    cleaned.subject =
      typeof body.subject === 'string' && body.subject.trim()
        ? body.subject.trim().slice(0, 200)
        : null;
  }

  if (!isPartial) {
    cleaned.audience = typeof body?.audience === 'string' ? body.audience.trim() : 'General';
    cleaned.purpose = typeof body?.purpose === 'string' ? body.purpose.trim() : '';
    cleaned.tone = typeof body?.tone === 'string' ? body.tone.trim() : 'Formal';
    cleaned.format = typeof body?.format === 'string' ? body.format.trim() : 'Formal Email';
  }

  return {
    isValid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    cleaned,
  };
}

router.get('/', async (req, res, next) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const drafts = await listDrafts(category, req.ownerId);
    const customCategories = drafts
      .map((d) => d.category)
      .filter((c) => c && !PREDEFINED_CATEGORIES.includes(c));
    const categories = Array.from(new Set([...PREDEFINED_CATEGORIES, ...customCategories]));

    return res.json({ drafts, categories });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const draft = await getDraftById(req.params.id, req.ownerId);
    return res.json(draft);
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { isValid, fieldErrors, cleaned } = validateDraftPayload(req.body, false);
    if (!isValid) {
      return res.status(400).json({
        error: 'Please fix the highlighted draft fields.',
        fieldErrors,
      });
    }

    const created = await createDraft(cleaned, req.ownerId);
    return res.status(201).json(created);
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const { isValid, fieldErrors, cleaned } = validateDraftPayload(req.body, true);
    if (!isValid || Object.keys(cleaned).length === 0) {
      return res.status(400).json({
        error: Object.keys(cleaned).length === 0 ? 'No valid fields provided to update.' : 'Please fix the highlighted fields.',
        fieldErrors,
      });
    }

    const updated = await updateDraft(req.params.id, cleaned, req.ownerId);
    return res.json(updated);
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const result = await deleteDraft(req.params.id, req.ownerId);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

export default router;
