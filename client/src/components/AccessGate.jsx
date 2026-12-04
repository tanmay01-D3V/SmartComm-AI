import { useState } from 'react';
import { Lock, Sparkles } from 'lucide-react';
import { verifyAccessCode } from '../services/api';
import StatusBanner from './StatusBanner';

export default function AccessGate({ onAuthenticated }) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      setError('Please enter the department access code.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await verifyAccessCode(trimmed);
      onAuthenticated(trimmed);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">SmartComm AI</h1>
            <p className="text-xs text-slate-500">
              College Department Communication Assistant
            </p>
          </div>
        </div>

        <p className="mb-5 text-sm text-slate-600">
          Enter your department access code to generate, edit, and organize
          communication drafts.
        </p>

        {error && (
          <div className="mb-4">
            <StatusBanner
              type="error"
              message={error}
              onDismiss={() => setError('')}
            />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="access-code"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Department Access Code
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                id="access-code"
                type="password"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter access code"
                autoFocus
                className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Verifying...' : 'Unlock Workspace'}
          </button>
        </form>
      </div>
    </div>
  );
}
