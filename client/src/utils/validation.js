/**
 * Validates the communication generator form inputs before calling /api/generate.
 */
export function validateCommunicationForm(formData) {
  const errors = {};
  const purpose = typeof formData?.purpose === 'string' ? formData.purpose.trim() : '';
  const details = typeof formData?.details === 'string' ? formData.details.trim() : '';
  if (formData?.dataProcessingConsent !== true) {
    errors.dataProcessingConsent =
      'Consent is required before sending details to the Gemini service.';
  }

  if (!purpose) {
    errors.purpose = 'Communication purpose is required.';
  } else if (purpose.length > 200) {
    errors.purpose = 'Purpose must be 200 characters or fewer.';
  }

  if (!details) {
    errors.details =
      'Please supply important details (names, dates, venues, deadlines).';
  } else if (details.length > 4000) {
    errors.details = 'Important details must be 4,000 characters or fewer.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validates draft metadata and body before saving to /api/drafts.
 */
export function validateSaveDraft({ body, title, category }) {
  if (!body?.trim()) {
    return { isValid: false, error: 'Generate or write a draft body before saving.' };
  }
  if (!title?.trim()) {
    return {
      isValid: false,
      error: 'Please enter a draft title so you can find it later.',
    };
  }
  if (title.trim().length > 120) {
    return { isValid: false, error: 'Draft title must be 120 characters or fewer.' };
  }
  if (!category?.trim()) {
    return { isValid: false, error: 'Please select or enter a category.' };
  }
  if (category.trim().length > 40) {
    return { isValid: false, error: 'Category name must be 40 characters or fewer.' };
  }
  return { isValid: true, error: '' };
}
