import { FolderOpen, LogOut, PenSquare, Sparkles } from 'lucide-react';

export default function Navbar({ activeTab, onTabChange, onLock, draftCount, user }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <span className="text-base font-semibold text-slate-900">
              SmartComm AI
            </span>
            <p className="text-xs text-slate-500">
              Department Communication Generator
            </p>
          </div>
        </div>

        <nav className="flex items-center gap-2" aria-label="Primary">
          <button
            type="button"
            onClick={() => onTabChange('generate')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              activeTab === 'generate'
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <PenSquare className="h-4 w-4" />
            Generate Draft
          </button>

          <button
            type="button"
            onClick={() => onTabChange('drafts')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              activeTab === 'drafts'
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FolderOpen className="h-4 w-4" />
            Saved Drafts
            {typeof draftCount === 'number' && (
              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs text-slate-700">
                {draftCount}
              </span>
            )}
          </button>

          {user ? (
            <div className="ml-2 flex items-center gap-2 border-l border-slate-200 pl-3">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-full border border-slate-200"
                />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </span>
              )}
              <div className="hidden leading-tight sm:block">
                <p className="max-w-[150px] truncate text-xs font-medium text-slate-700">
                  {user.displayName || 'Signed in'}
                </p>
                <p className="max-w-[170px] truncate text-[11px] text-slate-500">
                  {user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={onLock}
                title="Sign out"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onLock}
              title="Lock session"
              className="ml-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Lock
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
