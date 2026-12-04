import fs from 'node:fs';
import path from 'node:path';
import admin from 'firebase-admin';

let firestoreInstance = null;

/**
 * Initializes Firebase Admin SDK once and returns the Firestore instance.
 * Supports either FIREBASE_SERVICE_ACCOUNT_PATH or individual env vars.
 */
export function getFirestoreDb() {
  if (firestoreInstance) {
    return firestoreInstance;
  }

  if (!admin.apps.length) {
    const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim();

    if (serviceAccountPath) {
      const resolvedPath = path.resolve(process.cwd(), serviceAccountPath);
      if (!fs.existsSync(resolvedPath)) {
        const err = new Error(
          `Firebase service account file not found at: ${resolvedPath}. Check FIREBASE_SERVICE_ACCOUNT_PATH in server/.env.`
        );
        err.statusCode = 503;
        throw err;
      }
      const serviceAccount = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    } else if (
      process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY
    ) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
      });
    } else {
      const err = new Error(
        'Firebase credentials are not configured. Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_PROJECT_ID/CLIENT_EMAIL/PRIVATE_KEY in server/.env.'
      );
      err.statusCode = 503;
      throw err;
    }
  }

  firestoreInstance = admin.firestore();
  return firestoreInstance;
}
