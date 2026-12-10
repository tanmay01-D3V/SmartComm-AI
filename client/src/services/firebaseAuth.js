import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../config/firebase';

const AUTH_ERROR_MESSAGES = {
  'auth/popup-closed-by-user': 'Sign-in was cancelled. Please try again.',
  'auth/popup-blocked':
    'Your browser blocked the Google sign-in popup. Allow popups and try again.',
  'auth/cancelled-popup-request': 'Another sign-in attempt is already in progress.',
  'auth/unauthorized-domain':
    'This domain is not authorized for Google sign-in. Add it in Firebase Console → Authentication → Settings → Authorized domains.',
  'auth/operation-not-allowed':
    'Google sign-in is disabled for this Firebase project. Enable the Google provider in Firebase Console → Authentication → Sign-in method.',
  'auth/network-request-failed':
    'Network error while contacting Google. Check your connection and try again.',
  'auth/account-exists-with-different-credential':
    'An account already exists with this email using a different sign-in method.',
  'auth/invalid-api-key':
    'The Firebase Web API key is invalid. Re-copy the firebaseConfig values from Firebase Console.',
  'auth/configuration-not-found':
    'Firebase Authentication is not set up for this project. Enable the Google provider in Firebase Console → Authentication.',
};

export { isFirebaseConfigured };

export function watchAuthState(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle() {
  if (!auth || !googleProvider) {
    throw new Error(
      'Firebase Authentication is not configured. Add the VITE_FIREBASE_* values to client/.env.'
    );
  }

  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err) {
    const message = AUTH_ERROR_MESSAGES[err?.code];
    const mapped = new Error(message || 'Google sign-in failed. Please try again.');
    mapped.code = err?.code;
    throw mapped;
  }
}

export async function signOutFirebase() {
  if (auth) {
    await signOut(auth);
  }
}

export async function getFirebaseIdToken() {
  if (!auth?.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken();
  } catch {
    return null;
  }
}
