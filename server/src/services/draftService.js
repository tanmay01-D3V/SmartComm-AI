import admin from 'firebase-admin';
import { getFirestoreDb } from '../config/firebase.js';

const COLLECTION = 'drafts';

export const PREDEFINED_CATEGORIES = [
  'Leave Requests',
  'Event Invitations',
  'Reminders',
  'Official Updates',
  'Parent Communication',
  'External Communication',
];

/**
 * Maps raw Firestore / gRPC errors into safe, actionable HTTP errors.
 */
export function mapFirestoreError(err) {
  if (err?.statusCode) return err;

  const code = err?.code;
  const msg = String(err?.message || '').toLowerCase();

  if (code === 7 || msg.includes('permission_denied') || msg.includes('has not been used')) {
    const mapped = new Error(
      'Cloud Firestore API is not enabled or permission was denied for this Firebase project. Enable Firestore in Firebase Console and retry.'
    );
    mapped.statusCode = 503;
    return mapped;
  }

  if (code === 14 || code === 4 || msg.includes('unavailable') || msg.includes('deadline')) {
    const mapped = new Error(
      'Database service is temporarily unavailable. Please try again shortly.'
    );
    mapped.statusCode = 503;
    return mapped;
  }

  const mapped = new Error('A database error occurred while managing drafts.');
  mapped.statusCode = 500;
  return mapped;
}

function serializeDraft(doc) {
  const data = doc.data();
  return {
    id: doc.id,
    title: data.title,
    category: data.category,
    subject: data.subject ?? null,
    body: data.body,
    audience: data.audience,
    purpose: data.purpose,
    tone: data.tone,
    format: data.format,
    createdAt: data.createdAt?.toDate?.()?.toISOString() ?? null,
    updatedAt: data.updatedAt?.toDate?.()?.toISOString() ?? null,
  };
}

export async function listDrafts(categoryFilter, ownerId) {
  try {
    const db = getFirestoreDb();
    let query = db.collection(COLLECTION).where('ownerId', '==', ownerId);

    if (categoryFilter && categoryFilter !== 'All') {
      query = query.where('category', '==', categoryFilter);
    }

    const snapshot = await query.get();
    const drafts = snapshot.docs.map(serializeDraft);

    // Sort newest updated first in memory so no composite Firestore index is required
    drafts.sort((a, b) => {
      const timeA = a.updatedAt ? Date.parse(a.updatedAt) : 0;
      const timeB = b.updatedAt ? Date.parse(b.updatedAt) : 0;
      return timeB - timeA;
    });

    return drafts;
  } catch (err) {
    throw mapFirestoreError(err);
  }
}

export async function getDraftById(id, ownerId) {
  try {
    const db = getFirestoreDb();
    const doc = await db.collection(COLLECTION).doc(id).get();
    if (!doc.exists) {
      const err = new Error('Draft not found.');
      err.statusCode = 404;
      throw err;
    }
    if (doc.data()?.ownerId !== ownerId) {
      const err = new Error('Draft not found.');
      err.statusCode = 404;
      throw err;
    }
    return serializeDraft(doc);
  } catch (err) {
    throw mapFirestoreError(err);
  }
}

export async function createDraft(payload, ownerId) {
  try {
    const db = getFirestoreDb();
    const now = admin.firestore.FieldValue.serverTimestamp();

    const docRef = await db.collection(COLLECTION).add({
      ownerId,
      title: payload.title,
      category: payload.category,
      subject: payload.subject ?? null,
      body: payload.body,
      audience: payload.audience,
      purpose: payload.purpose,
      tone: payload.tone,
      format: payload.format,
      createdAt: now,
      updatedAt: now,
    });

    const savedDoc = await docRef.get();
    return serializeDraft(savedDoc);
  } catch (err) {
    throw mapFirestoreError(err);
  }
}

export async function updateDraft(id, updates, ownerId) {
  try {
    const db = getFirestoreDb();
    const docRef = db.collection(COLLECTION).doc(id);
    const existing = await docRef.get();

    if (!existing.exists || existing.data()?.ownerId !== ownerId) {
      const err = new Error('Draft not found.');
      err.statusCode = 404;
      throw err;
    }

    await docRef.update({
      ...updates,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    const updated = await docRef.get();
    return serializeDraft(updated);
  } catch (err) {
    throw mapFirestoreError(err);
  }
}

export async function deleteDraft(id, ownerId) {
  try {
    const db = getFirestoreDb();
    const docRef = db.collection(COLLECTION).doc(id);
    const existing = await docRef.get();

    if (!existing.exists || existing.data()?.ownerId !== ownerId) {
      const err = new Error('Draft not found.');
      err.statusCode = 404;
      throw err;
    }

    await docRef.delete();
    return { deleted: true, id };
  } catch (err) {
    throw mapFirestoreError(err);
  }
}
