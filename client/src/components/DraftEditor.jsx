import { useEffect, useState } from 'react';
import { Check, Copy, Info, RotateCcw, Save } from 'lucide-react';
import { PREDEFINED_CATEGORIES } from '../constants/options';

export default function DraftEditor({
  draft,
  availableCategories,
  onChangeDraft,
  onSaveDraft,
  onReset,
  isGenerating,
  isSaving,
  hasUnsavedChanges,
  editingDraftId,
}) {
  const [copied, setCopied] = useState(false);
  const [title, setTitle] = useState(draft.title || '');
  const [selectedCategory, setSelectedCategory] = useState(
    draft.category || 'Academic'
  );
  const [customCategory, setCustomCategory] = useState('');
  const [saveError, setSaveError] = useState('');

  const allCategories = Array.from(
    new Set([...PREDEFINED_CATEGORIES, ...(availableCategories || [])])
  );

  useEffect(() => {
    setTitle(draft.title || '');
    if (draft.category && !allCategories.includes(draft.category)) {
      setSelectedCategory('__custom__');
      setCustomCategory(draft.category);
    } else {
      setSelectedCategory(draft.category || 'Academic');
      setCustomCategory('');
    }
    setSaveError('');
  }, [draft.title, draft.category, editingDraftId]);

  const showSubject = draft.format !== 'Short Message';
  const wordCount = draft.body?.trim()
    ? draft.body.trim().split(/\s+/).length
    : 0;

  async function handleCopy() {
    const textToCopy =
      showSubject && draft.subject
        ? `Subject: ${draft.subject}\n\n${draft.body}`
        : draft.body;

    if (!textToCopy.trim()) return;
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleSaveClick(e) {
    e.preventDefault();
    const resolvedCategory =
      selectedCategory === '__custom__'
        ? customCategory.trim()
        : selectedCategory;

    if (!draft.body?.trim()) {
      setSaveError('Generate or write a draft body before saving.');
      return;
    }
    if (!title.trim()) {
      setSaveError('Please enter a draft title so you can find it later.');
      return;
    }
    if (!resolvedCategory) {
      setSaveError('Please select or enter a category.');
      return;
    }

    setSaveError('');
    onSaveDraft({
      title: title.trim(),
      category: resolvedCategory,
    });
  }

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-900">
              {editingDraftId ? 'Edit Saved Draft' : 'Review & Edit Draft'}
            </h2>
            {hasUnsavedChanges && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                Unsaved edits
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            Verify all names, dates, and venues before copying or saving.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!draft.body?.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Text
              </>
            )}
          </button>

          {editingDraftId && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              New Draft
            </button>
          )}
        </div>
      </div>

      <div className="mb-4 flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">
        <Info className="h-4 w-4 shrink-0 text-slate-500" />
        <span>
          <strong>Manual Review Only:</strong> SmartComm AI never sends emails
          or messages automatically.
        </span>
      </div>

      <div className="flex-1 space-y-4">
        {isGenerating ? (
          <div
            aria-busy="true"
            aria-live="polite"
            className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
          >
            <p className="text-xs font-medium text-slate-600">
              Drafting communication with SmartComm AI...
            </p>
            <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
            <div className="space-y-2 pt-2">
              <div className="h-3 w-full animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-11/12 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-4/5 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-5/6 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-slate-200" />
            </div>
          </div>
        ) : (
          <>
            {showSubject && (
              <div>
                <label
                  htmlFor="draft-subject"
                  className="mb-1.5 block text-xs font-medium text-slate-700"
                >
                  Subject / Title
                </label>
                <input
                  id="draft-subject"
                  type="text"
                  value={draft.subject || ''}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, subject: e.target.value })
                  }
                  placeholder="Generated subject line will appear here"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
                />
              </div>
            )}

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="draft-body"
                  className="block text-xs font-medium text-slate-700"
                >
                  Message Body
                </label>
                <span className="text-xs text-slate-400">
                  {wordCount} {wordCount === 1 ? 'word' : 'words'}
                </span>
              </div>
              <textarea
                id="draft-body"
                rows={10}
                value={draft.body || ''}
                onChange={(e) => onChangeDraft({ ...draft, body: e.target.value })}
                placeholder="Your AI-generated draft will appear here for review and editing..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[15px] leading-relaxed focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              />
            </div>
          </>
        )}
      </div>

      <form
        onSubmit={handleSaveClick}
        className="mt-5 border-t border-slate-200 pt-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="save-title"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Draft Label
            </label>
            <input
              id="save-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., CS-301 Midterm Notice"
              maxLength={120}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="save-category"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Category
            </label>
            <select
              id="save-category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            >
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
              <option value="__custom__">+ Create custom category...</option>
            </select>
          </div>
        </div>

        {selectedCategory === '__custom__' && (
          <div className="mt-3">
            <label
              htmlFor="custom-category"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Custom Category Name
            </label>
            <input
              id="custom-category"
              type="text"
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              placeholder="e.g., Placements or Alumni"
              maxLength={40}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            />
          </div>
        )}

        {saveError && (
          <p className="mt-2 text-xs text-red-600">{saveError}</p>
        )}

        <button
          type="submit"
          disabled={isSaving || !draft.body?.trim()}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {isSaving
            ? 'Saving...'
            : editingDraftId
              ? 'Update Saved Draft'
              : 'Save Draft'}
        </button>
      </form>
    </div>
  );
}
