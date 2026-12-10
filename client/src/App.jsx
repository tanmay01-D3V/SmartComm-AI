import { useCallback, useEffect, useState } from 'react';
import AccessGate from './components/AccessGate';
import CommunicationForm from './components/CommunicationForm';
import DraftEditor from './components/DraftEditor';
import Navbar from './components/Navbar';
import SavedDraftsPage from './components/SavedDraftsPage';
import StatusBanner from './components/StatusBanner';
import {
  AUDIENCES,
  FORMATS,
  PREDEFINED_CATEGORIES,
  TONES,
} from './constants/options';
import {
  clearStoredAccessCode,
  checkSession,
  createDraft,
  deleteDraft,
  fetchDrafts,
  generateDraft,
  logoutSession,
  setStoredAccessCode,
  updateDraft,
} from './services/api';
import {
  isFirebaseConfigured,
  signOutFirebase,
  watchAuthState,
} from './services/firebaseAuth';
import { validateCommunicationForm } from './utils/validation';

const INITIAL_FORM = {
  audience: AUDIENCES[0],
  format: FORMATS[0],
  tone: TONES[0],
  purpose: '',
  details: '',
  dataProcessingConsent: false,
};

const INITIAL_DRAFT = {
  title: '',
  category: PREDEFINED_CATEGORIES[0],
  subject: '',
  body: '',
  format: FORMATS[0],
};

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [hasAccessCodeSession, setHasAccessCodeSession] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('generate');

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isGenerating, setIsGenerating] = useState(false);

  const [draft, setDraft] = useState(INITIAL_DRAFT);
  const [editingDraftId, setEditingDraftId] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [savedDrafts, setSavedDrafts] = useState([]);
  const [categories, setCategories] = useState(PREDEFINED_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isLoadingDrafts, setIsLoadingDrafts] = useState(false);

  const [banner, setBanner] = useState(null);

  const authorized = Boolean(firebaseUser) || hasAccessCodeSession;

  useEffect(() => {
    let active = true;

    const unsubscribe = watchAuthState((user) => {
      if (!active) return;
      setFirebaseUser(user);
      setIsAuthLoading(false);
    });

    // Also restore the legacy access-code session when that fallback is used.
    checkSession()
      .then((data) => {
        if (active && data?.provider !== 'firebase') {
          setHasAccessCodeSession(true);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const handleAuthError = useCallback((err) => {
    if (err.status === 401 || err.status === 403) {
      signOutFirebase().catch(() => {});
      clearStoredAccessCode();
      setFirebaseUser(null);
      setHasAccessCodeSession(false);
      setBanner({ type: 'error', message: err.message });
      return true;
    }
    return false;
  }, []);

  const loadSavedDrafts = useCallback(async () => {
    setIsLoadingDrafts(true);
    try {
      const data = await fetchDrafts('All');
      setSavedDrafts(data.drafts || []);
      if (data.categories?.length) {
        setCategories(data.categories);
      }
    } catch (err) {
      if (!handleAuthError(err)) {
        setBanner({ type: 'error', message: err.message });
      }
    } finally {
      setIsLoadingDrafts(false);
    }
  }, [handleAuthError]);

  useEffect(() => {
    if (authorized) {
      loadSavedDrafts();
    }
  }, [authorized, loadSavedDrafts]);

  function handleAuthenticated(code) {
    setStoredAccessCode(code);
    setHasAccessCodeSession(true);
    setBanner(null);
  }

  async function handleLock() {
    await signOutFirebase().catch(() => {});
    logoutSession().catch(() => {});
    clearStoredAccessCode();
    setFirebaseUser(null);
    setHasAccessCodeSession(false);
    setBanner(null);
  }

  async function handleGenerate(e) {
    e.preventDefault();
    const { isValid, errors } = validateCommunicationForm(formData);
    if (!isValid) {
      setFieldErrors(errors);
      setBanner({
        type: 'error',
        message: 'Please fill in all required fields before generating.',
      });
      return;
    }

    setFieldErrors({});
    setBanner(null);
    setIsGenerating(true);

    try {
      const result = await generateDraft(formData);
      setEditingDraftId(null);
      setDraft((prev) => ({
        ...prev,
        title: formData.purpose.trim().slice(0, 80),
        subject: result.subject ?? '',
        body: result.body,
        format: formData.format,
      }));
      setHasUnsavedChanges(true);
      setBanner({
        type: 'success',
        message:
          'Draft generated. Please review and edit it before copying or saving.',
      });
    } catch (err) {
      if (!handleAuthError(err)) {
        setFieldErrors(err.fieldErrors || {});
        setBanner({ type: 'error', message: err.message });
      }
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleSaveDraft({ title, category }) {
    setIsSaving(true);
    setBanner(null);

    try {
      if (editingDraftId) {
        const updated = await updateDraft(editingDraftId, {
          title,
          category,
          subject: draft.format === 'Short Message' ? null : draft.subject,
          body: draft.body,
        });
        setSavedDrafts((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        setDraft((prev) => ({ ...prev, title, category }));
        setHasUnsavedChanges(false);
        setBanner({ type: 'success', message: 'Saved draft updated.' });
      } else {
        const created = await createDraft({
          title,
          category,
          subject: draft.format === 'Short Message' ? null : draft.subject,
          body: draft.body,
          audience: formData.audience,
          purpose: formData.purpose.trim() || title,
          tone: formData.tone,
          format: draft.format || formData.format,
        });
        setSavedDrafts((prev) => [created, ...prev]);
        setEditingDraftId(created.id);
        setDraft((prev) => ({ ...prev, title, category }));
        setHasUnsavedChanges(false);
        setBanner({
          type: 'success',
          message: `Draft saved under "${category}".`,
        });
      }

      if (!categories.includes(category)) {
        setCategories((prev) => [...prev, category]);
      }
    } catch (err) {
      if (!handleAuthError(err)) {
        setBanner({ type: 'error', message: err.message });
      }
    } finally {
      setIsSaving(false);
    }
  }

  function handleLoadDraft(item) {
    setEditingDraftId(item.id);
    setHasUnsavedChanges(false);
    setDraft({
      title: item.title,
      category: item.category,
      subject: item.subject || '',
      body: item.body,
      format: item.format || FORMATS[0],
    });
    setFormData((prev) => ({
      ...prev,
      audience: item.audience || prev.audience,
      format: item.format || prev.format,
      tone: item.tone || prev.tone,
      purpose: item.purpose || item.title,
    }));
    setActiveTab('generate');
    setBanner({
      type: 'info',
      message: `Loaded "${item.title}" for editing.`,
    });
  }

  async function handleDeleteDraft(id) {
    try {
      await deleteDraft(id);
      setSavedDrafts((prev) => prev.filter((item) => item.id !== id));
      if (editingDraftId === id) {
        setEditingDraftId(null);
      }
      setBanner({ type: 'success', message: 'Draft deleted.' });
    } catch (err) {
      if (!handleAuthError(err)) {
        setBanner({ type: 'error', message: err.message });
      }
    }
  }

  function handleResetEditor() {
    setEditingDraftId(null);
    setHasUnsavedChanges(false);
    setDraft(INITIAL_DRAFT);
    setBanner(null);
  }

  function handleClearForm() {
    setFormData(INITIAL_FORM);
    setFieldErrors({});
  }

  function handleDraftChange(updated) {
    setDraft(updated);
    setHasUnsavedChanges(true);
  }

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600" />
          Checking your sign-in…
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <AccessGate
        onAuthenticated={handleAuthenticated}
        firebaseConfigured={isFirebaseConfigured}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLock={handleLock}
        draftCount={savedDrafts.length}
        user={firebaseUser}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {banner && (
          <div className="mb-5">
            <StatusBanner
              type={banner.type}
              message={banner.message}
              onDismiss={() => setBanner(null)}
            />
          </div>
        )}

        {activeTab === 'generate' ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <CommunicationForm
              formData={formData}
              onChange={setFormData}
              onSubmit={handleGenerate}
              onClear={handleClearForm}
              fieldErrors={fieldErrors}
              isGenerating={isGenerating}
            />

            <DraftEditor
              draft={draft}
              availableCategories={categories}
              onChangeDraft={handleDraftChange}
              onSaveDraft={handleSaveDraft}
              onReset={handleResetEditor}
              isGenerating={isGenerating}
              isSaving={isSaving}
              hasUnsavedChanges={hasUnsavedChanges}
              editingDraftId={editingDraftId}
            />
          </div>
        ) : (
          <SavedDraftsPage
            drafts={savedDrafts}
            categories={categories}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            onLoadDraft={handleLoadDraft}
            onDeleteDraft={handleDeleteDraft}
            isLoading={isLoadingDrafts}
          />
        )}
      </main>
    </div>
  );
}
