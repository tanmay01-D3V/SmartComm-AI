#!/usr/bin/env node
/**
 * Reassigns existing draft documents to a Firebase Authentication user.
 *
 * Background: before Firebase Auth, drafts were owned by a random access-code
 * session ID. Those drafts are invisible after signing in with Google because
 * ownership is now the Firebase UID. This script moves them safely.
 *
 * Run from the `server/` directory:
 *
 *   node scripts/migrate-draft-owners.mjs --email=you@example.com --orphaned
 *   node scripts/migrate-draft-owners.mjs --email=you@example.com --orphaned --apply
 *   node scripts/migrate-draft-owners.mjs --email=you@example.com --from=<oldOwnerId> --apply
 *
 * Without --apply the script only prints a preview.
 */
import 'dotenv/config';
import admin from 'firebase-admin';
import { getFirebaseApp } from '../src/config/firebase.js';

const DRAFTS = 'drafts';

function parseArgs(argv) {
  const args = { apply: false, orphaned: false };

  for (const arg of argv) {
    if (arg === '--apply') args.apply = true;
    else if (arg === '--orphaned') args.orphaned = true;
    else if (arg === '--help' || arg === '-h') args.help = true;
    else if (arg.startsWith('--from=')) args.from = arg.slice('--from='.length);
    else if (arg.startsWith('--uid=')) args.uid = arg.slice('--uid='.length);
    else if (arg.startsWith('--email=')) args.email = arg.slice('--email='.length);
    else throw new Error(`Unknown argument: ${arg}`);
  }

  return args;
}

function usage() {
  console.log(`Usage:
  node scripts/migrate-draft-owners.mjs --email=<user@example.com> (--orphaned | --from=<ownerId>) [--apply]
  node scripts/migrate-draft-owners.mjs --uid=<firebaseUid> (--orphaned | --from=<ownerId>) [--apply]

Options:
  --orphaned   Migrate drafts whose ownerId is not an existing Firebase Auth user.
  --from=ID    Migrate only drafts currently owned by ID.
  --apply      Write changes. Without this flag the script is a dry run.`);
}

function shortId(value) {
  if (!value) return '(missing)';
  return `${String(value).slice(0, 8)}…`;
}

async function resolveTargetUser(auth, args) {
  if (args.uid) {
    const user = await auth.getUser(args.uid);
    return { uid: user.uid, email: user.email ?? null };
  }
  if (args.email) {
    const user = await auth.getUserByEmail(args.email);
    return { uid: user.uid, email: user.email ?? null };
  }
  return null;
}

async function findOrphanedOwners(auth, docs, targetUid) {
  const ownerIds = new Set(
    docs.map((doc) => doc.data().ownerId).filter((ownerId) => Boolean(ownerId))
  );
  const orphaned = new Set();

  for (const ownerId of ownerIds) {
    if (ownerId === targetUid) continue;
    try {
      await auth.getUser(ownerId);
    } catch (err) {
      if (err?.code === 'auth/user-not-found') {
        orphaned.add(ownerId);
      } else {
        throw err;
      }
    }
  }

  return orphaned;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    usage();
    return;
  }
  if (!args.uid && !args.email) {
    throw new Error('Provide --email=<address> or --uid=<firebaseUid>.');
  }
  if (!args.orphaned && !args.from) {
    throw new Error('Provide --orphaned or --from=<oldOwnerId> to select drafts.');
  }
  if (args.orphaned && args.from) {
    throw new Error('Use either --orphaned or --from, not both.');
  }

  const app = getFirebaseApp();
  const auth = app.auth();
  const db = app.firestore();

  const target = await resolveTargetUser(auth, args);
  if (!target) {
    throw new Error('Could not find the target Firebase Auth user.');
  }

  let docs;
  if (args.from) {
    const snapshot = await db.collection(DRAFTS).where('ownerId', '==', args.from).get();
    docs = snapshot.docs;
  } else {
    const snapshot = await db.collection(DRAFTS).get();
    const orphaned = await findOrphanedOwners(auth, snapshot.docs, target.uid);
    docs = snapshot.docs.filter((doc) => {
      const ownerId = doc.data().ownerId;
      return !ownerId || orphaned.has(ownerId);
    });
  }

  console.log(`Target user: ${target.email ?? '(no email)'} (${target.uid})`);
  console.log(`Drafts selected: ${docs.length}`);

  for (const doc of docs) {
    const data = doc.data();
    const label = typeof data.title === 'string' ? data.title.slice(0, 60) : '(untitled)';
    console.log(`  - ${doc.id} | owner ${shortId(data.ownerId)} | ${label}`);
  }

  if (docs.length === 0) {
    console.log('Nothing to migrate.');
    return;
  }
  if (!args.apply) {
    console.log('\nDry run only. Re-run with --apply to write these changes.');
    return;
  }

  const FieldValue = admin.firestore.FieldValue;
  let batch = db.batch();
  let pending = 0;
  let migrated = 0;

  for (const doc of docs) {
    const previousOwnerId = doc.data().ownerId ?? null;
    batch.update(doc.ref, {
      ownerId: target.uid,
      previousOwnerId,
      ownerMigratedAt: FieldValue.serverTimestamp(),
    });
    pending += 1;
    migrated += 1;

    if (pending === 400) {
      await batch.commit();
      batch = db.batch();
      pending = 0;
    }
  }

  if (pending > 0) {
    await batch.commit();
  }

  console.log(`\nMigrated ${migrated} draft(s) to ${target.email ?? target.uid}.`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(`Migration failed: ${err.message}`);
    process.exit(1);
  });
