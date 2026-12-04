import { useState } from 'react';
import { FolderOpen, Pencil, Search, Trash2 } from 'lucide-react';
import { PREDEFINED_CATEGORIES } from '../constants/options';

export default function SavedDraftsPage({
  drafts,
  categories,
  selectedCategory,
  onSelectCategory,
  onLoadDraft,
  onDeleteDraft,
  isLoading,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const filterTabs = Array.from(
    new Set(['All', ...PREDEFINED_CATEGORIES, ...(categories || [])])
  );

  const filteredDrafts = drafts.filter((draft) => {
    const matchesCategory =
      selectedCategory === 'All' || draft.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      draft.title?.toLowerCase().includes(q) ||
      draft.subject?.toLowerCase().includes(q) ||
      draft.body?.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Saved Drafts</h2>
          <p className="text-sm text-slate-500">
            Browse, filter by category, or reopen a draft for editing.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search drafts..."
            aria-label="Search saved drafts"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {filterTabs.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => onSelectCategory(cat)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              selectedCategory === cat
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Loading saved drafts...
        </div>
      ) : filteredDrafts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <FolderOpen className="mx-auto mb-3 h-8 w-8 text-slate-400" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-700">
            {drafts.length === 0
              ? 'No drafts saved yet'
              : 'No drafts match your current filter'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {drafts.length === 0
              ? 'Generate a communication draft and save it to see it here.'
              : 'Try selecting a different category or clearing your search.'}
          </p>
          {drafts.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onSelectCategory('All');
              }}
              className="mt-4 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredDrafts.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300"
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                    {item.category}
                  </span>
                  <span className="text-xs text-slate-400">
                    {item.updatedAt
                      ? new Date(item.updatedAt).toLocaleDateString()
                      : ''}
                  </span>
                </div>

                <h3 className="line-clamp-1 text-base font-semibold text-slate-900">
                  {item.title}
                </h3>

                {item.subject && (
                  <p className="mt-1 line-clamp-1 text-xs font-medium text-slate-600">
                    Subject: {item.subject}
                  </p>
                )}

                <p className="mt-2 line-clamp-3 text-sm text-slate-600">
                  {item.body}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-500">
                  {item.format} · {item.audience}
                </span>

                <div className="flex items-center gap-1.5">
                  {confirmDeleteId === item.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteDraft(item.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-red-700"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onLoadDraft(item)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Delete ${item.title}`}
                        className="inline-flex items-center rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
