const API_BASE =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:5000/api';

const ACCESS_CODE_KEY = 'smartcomm_access_code';

export function getStoredAccessCode() {
  return sessionStorage.getItem(ACCESS_CODE_KEY) || '';
}

export function setStoredAccessCode(code) {
  sessionStorage.setItem(ACCESS_CODE_KEY, code);
}

export function clearStoredAccessCode() {
  sessionStorage.removeItem(ACCESS_CODE_KEY);
}

async function request(path, options = {}) {
  const code = getStoredAccessCode();
  const headers = {
    'Content-Type': 'application/json',
    ...(code ? { 'x-access-code': code } : {}),
    ...options.headers,
  };

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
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
