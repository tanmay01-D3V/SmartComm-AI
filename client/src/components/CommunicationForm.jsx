import { Eraser, ShieldAlert, Sparkles } from 'lucide-react';
import { AUDIENCES, FORMATS, TONES } from '../constants/options';

export default function CommunicationForm({
  formData,
  onChange,
  onSubmit,
  onClear,
  fieldErrors,
  isGenerating,
}) {
  function handleField(name, value) {
    onChange({ ...formData, [name]: value });
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="mb-5 flex items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Communication Details
          </h2>
          <p className="text-xs text-slate-500">
            Provide the audience, format, tone, and exact facts to preserve.
          </p>
        </div>
        {onClear && (formData.purpose || formData.details) && (
          <button
            type="button"
            onClick={onClear}
            disabled={isGenerating}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
            Clear
          </button>
        )}
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="audience"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Recipient / Audience
            </label>
            <select
              id="audience"
              value={formData.audience}
              onChange={(e) => handleField('audience', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            >
              {AUDIENCES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {fieldErrors.audience && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.audience}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="format"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Format
            </label>
            <select
              id="format"
              value={formData.format}
              onChange={(e) => handleField('format', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            >
              {FORMATS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {fieldErrors.format && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.format}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="tone"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Desired Tone
            </label>
            <select
              id="tone"
              value={formData.tone}
              onChange={(e) => handleField('tone', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            >
              {TONES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {fieldErrors.tone && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.tone}</p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="purpose"
            className="mb-1.5 block text-xs font-medium text-slate-700"
          >
            Communication Purpose <span className="text-red-500">*</span>
          </label>
          <input
            id="purpose"
            type="text"
            value={formData.purpose}
            onChange={(e) => handleField('purpose', e.target.value)}
            placeholder="e.g., Rescheduling CS-301 Midterm Lab Exam"
            maxLength={200}
            aria-invalid={Boolean(fieldErrors.purpose)}
            aria-describedby={fieldErrors.purpose ? 'purpose-error' : undefined}
            className={`w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:outline-none ${
              fieldErrors.purpose
                ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200'
            }`}
          />
          {fieldErrors.purpose && (
            <p id="purpose-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.purpose}
            </p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="details"
              className="block text-xs font-medium text-slate-700"
            >
              Important Details (Names, Dates, Venues, Deadlines){' '}
              <span className="text-red-500">*</span>
            </label>
            <span className="text-xs text-slate-400">
              {formData.details.length}/4000
            </span>
          </div>
          <textarea
            id="details"
            rows={6}
            value={formData.details}
            onChange={(e) => handleField('details', e.target.value)}
            placeholder={
              'Example:\n- Course: CS-301 Data Structures Lab\n- New Date & Time: 14 October 2026, 10:30 AM\n- Venue: Lab 402, Academic Block B\n- Faculty Coordinator: Dr. A. Rao\n- Bring student ID card'
            }
            maxLength={4000}
            aria-invalid={Boolean(fieldErrors.details)}
            aria-describedby={fieldErrors.details ? 'details-error' : undefined}
            className={`w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:outline-none ${
              fieldErrors.details
                ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200'
            }`}
          />
          {fieldErrors.details && (
            <p id="details-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.details}
            </p>
          )}
        </div>

        <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Privacy notice: The purpose and important details are sent to
            Google Gemini for draft generation. Avoid sensitive personal
            records unless necessary.
          </span>
        </div>

        <label className="flex items-start gap-2 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={Boolean(formData.dataProcessingConsent)}
            onChange={(e) => handleField('dataProcessingConsent', e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300"
            aria-invalid={Boolean(fieldErrors.dataProcessingConsent)}
          />
          <span>I consent to sending this draft input to Google Gemini.</span>
        </label>
        {fieldErrors.dataProcessingConsent && (
          <p className="text-xs text-red-600">
            {fieldErrors.dataProcessingConsent}
          </p>
        )}

        <button
          type="submit"
          disabled={isGenerating}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" />
          {isGenerating ? 'Generating Draft...' : 'Generate Draft with AI'}
        </button>
      </div>
    </form>
  );
}
