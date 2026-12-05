/**
 * Centralized Express error handler that avoids leaking internal stack traces.
 */
export function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || 500;
  const message =
    statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'An unexpected server error occurred. Please try again.'
      : err.message || 'An unexpected error occurred.';

  if (statusCode >= 500) {
    const diagnostics = [
      err.providerStatus && `providerStatus=${err.providerStatus}`,
      err.providerCode && `providerCode=${err.providerCode}`,
    ]
      .filter(Boolean)
      .join(' ');
    console.error(
      `[Server Error ${statusCode}]${diagnostics ? ` ${diagnostics}` : ''}:`,
      err.message
    );
  }

  res.status(statusCode).json({
    error: message,
    ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
  });
}
