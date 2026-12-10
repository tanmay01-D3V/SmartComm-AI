import { getFirebaseIdToken } from './firebaseAuth';

const API_BASE = import.meta.env.PROD
  ? '/api'
  : import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:5000/api';

let hasAuthenticatedSession = false;

export function getStoredAccessCode() {
  return hasAuthenticatedSession;
}

export function setStoredAccessCode(_code) {
  hasAuthenticatedSession = true;
}

export function clearStoredAccessCode() {
  hasAuthenticatedSession = false;
}

async function request(path, options = {}) {
  const idToken = await getFirebaseIdToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
    ...options.headers,
  };

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new Error(
      'Unable to reach the SmartComm server. Make sure the backend is running on port 5000.'
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.fieldErrors = data.fieldErrors || {};
    throw err;
  }
  return data;
}

export async function verifyAccessCode(accessCode) {
  return request('/auth/verify', {
    method: 'POST',
    body: JSON.stringify({ accessCode }),
  });
}

export async function checkSession() {
  return request('/auth/status');
}

export async function logoutSession() {
  return request('/auth/logout', { method: 'POST' });
}

export async function generateDraft(payload) {
  return request('/generate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchDrafts(category = 'All') {
  const query =
    category && category !== 'All'
      ? `?category=${encodeURIComponent(category)}`
      : '';
  return request(`/drafts${query}`);
}

export async function createDraft(payload) {
  return request('/drafts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateDraft(id, payload) {
  return request(`/drafts/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteDraft(id) {
  return request(`/drafts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
