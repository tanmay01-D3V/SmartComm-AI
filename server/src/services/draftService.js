import admin from 'firebase-admin';
import { getFirestoreDb } from '../config/firebase.js';

const COLLECTION = 'drafts';

export const PREDEFINED_CATEGORIES = [
  'Academic',
  'Events',
  'Administrative',
  'Urgent',
  'General',
];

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

export async function listDrafts(categoryFilter) {
  const db = getFirestoreDb();
  let query = db.collection(COLLECTION);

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
}

export async function createDraft(payload) {
  const db = getFirestoreDb();
  const now = admin.firestore.FieldValue.serverTimestamp();

  const docRef = await db.collection(COLLECTION).add({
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
}

export async function updateDraft(id, updates) {
  const db = getFirestoreDb();
  const docRef = db.collection(COLLECTION).doc(id);
  const existing = await docRef.get();

  if (!existing.exists) {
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
}

export async function deleteDraft(id) {
  const db = getFirestoreDb();
  const docRef = db.collection(COLLECTION).doc(id);
  const existing = await docRef.get();

  if (!existing.exists) {
    const err = new Error('Draft not found.');
    err.statusCode = 404;
    throw err;
  }

  await docRef.delete();
  return { deleted: true, id };
}
