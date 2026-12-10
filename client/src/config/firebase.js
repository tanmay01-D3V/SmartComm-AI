import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
};

function hasRealValue(value) {
  return (
    typeof value === 'string' &&
    value.trim() !== '' &&
    !value.includes('YOUR_') &&
    !value.includes('<')
  );
}

export const isFirebaseConfigured = Boolean(
  hasRealValue(firebaseConfig.apiKey) &&
    hasRealValue(firebaseConfig.authDomain) &&
    hasRealValue(firebaseConfig.projectId) &&
    hasRealValue(firebaseConfig.appId)
);

export const auth = isFirebaseConfigured ? getAuth(initializeApp(firebaseConfig)) : null;

export const googleProvider = isFirebaseConfigured ? new GoogleAuthProvider() : null;

if (auth) {
  googleProvider.setCustomParameters({ prompt: 'select_account' });
  setPersistence(auth, browserLocalPersistence).catch(() => {
    // Persistence is best-effort; sign-in still works for the current tab.
  });
}
