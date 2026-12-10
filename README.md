# SmartComm AI

An AI-assisted professional email, notice, reminder, and short-message generator for a college department. Built with React (Vite + Tailwind CSS), Node.js + Express, Google Gemini API (`@google/genai`), Firebase Authentication (Google sign-in), and Firebase Firestore (`firebase-admin`).

> **Manual Review Guardrail:** SmartComm AI generates and stores drafts for review and editing only. It **never** sends emails or messages automatically.

---

## Project Structure

```text
AI_Tools_Final_Project/
├── client/                  # React + Vite + Tailwind CSS frontend
│   ├── .env.example
│   └── src/
│       ├── components/      # AccessGate, Navbar, CommunicationForm, DraftEditor, SavedDraftsPage
│       ├── config/          # firebase.js (Firebase Web SDK)
│       ├── constants/       # Audiences, formats, tones, predefined categories
│       └── services/        # API client (api.js), firebaseAuth.js
└── server/                  # Node.js + Express backend
    ├── .env.example
    ├── src/
    │   ├── config/          # gemini.js, firebase.js
    │   ├── middleware/      # authMiddleware.js (Firebase token + access code), rateLimiter.js, errorHandler.js
    │   ├── routes/          # generateRoutes.js, draftRoutes.js
    │   └── services/        # promptBuilder.js, geminiService.js, draftService.js
    └── tests/               # Node built-in unit tests
```

---

## Setup & Configuration

### 1. Enable Firebase Authentication

1. Open the [Firebase Console](https://console.firebase.google.com/) and select the `smartcomm-23ef4` project.
2. Go to **Authentication** → **Get started** → **Sign-in method**.
3. Enable the **Google** provider, choose a support email, and save.
4. Under **Authentication** → **Settings** → **Authorized domains**, confirm
   `localhost` is present and add your deployed Vercel domain (for example
   `your-app.vercel.app`).
5. Go to **Project Settings** (gear icon) → **General** → **Your apps** and
   register a **Web app** (or reuse an existing one). Copy the `firebaseConfig`
   values; they go into `client/.env` in step 3.

Google sign-in is the primary authentication method. New users are created
automatically the first time they sign in; no separate registration step is
required. Drafts are scoped to the signed-in user's Firebase UID.

### 2. Configure the Backend (`server/.env`)

Create `server/.env` with the variables below:
1. **Google Gemini API Key:**
   - Go to [Google AI Studio](https://aistudio.google.com/) and copy your API key.
   - Paste it into `GEMINI_API_KEY=...` in `server/.env`.
   - Keep `GEMINI_MODEL=gemini-3.5-flash-lite` (or change to another supported Gemini model).
2. **Firebase Admin (Service Account):**
   - Open the [Firebase Console](https://console.firebase.google.com/) and select your project.
   - Ensure **Firestore Database** is created (in Native mode).
   - Go to **Project Settings** (gear icon) → **Service accounts** → **Generate new private key**.
   - Save the downloaded JSON file as `server/serviceAccountKey.json` (this file is already ignored by `.gitignore`).
   - Set `FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json` in `server/.env`,
     or use the individual `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and
     `FIREBASE_PRIVATE_KEY` values.
   - The same service account verifies Google ID tokens sent by the frontend.
3. **Optional access-code fallback:**
   - Set `ACCESS_CODE` to a shared department code if you want a backup sign-in
     method when Google sign-in is unavailable.
   - Leave it empty to make Firebase Authentication the only sign-in method.

### 3. Configure the Frontend (`client/.env`)

Create `client/.env` with the API URL and the Firebase Web App config:

```dotenv
VITE_API_BASE_URL=http://localhost:5001/api

VITE_FIREBASE_API_KEY=your-web-api-key
VITE_FIREBASE_AUTH_DOMAIN=smartcomm-23ef4.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=smartcomm-23ef4
VITE_FIREBASE_APP_ID=your-web-app-id
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
```

If the `VITE_FIREBASE_*` values are missing, the Google sign-in button is
replaced by a configuration warning and the access-code fallback remains usable.
If `VITE_API_BASE_URL` is omitted, the frontend uses `http://localhost:5000/api`.

---

## Running Locally

Install dependencies (if not already installed):

```bash
npm --prefix server install
npm --prefix client install
```

Start the backend (in terminal 1):

```bash
npm --prefix server run dev
```

Start the frontend (in terminal 2):

```bash
npm --prefix client run dev
```

Open `http://localhost:5173` and click **Continue with Google**, or use the
department access code if the fallback is configured.

---

## Verification

- **Backend unit tests:** `npm --prefix server test`
- **Frontend unit tests:** `npm --prefix client test`
- **Frontend production build:** `npm --prefix client run build`

The test suite covers frontend form/save validation, backend draft payload validation,
Firestore error mapping, the six-part prompt structure, Gemini consent, and five
representative communication scenarios. Unit tests do not call a live Gemini account.

## Draft Storage and Per-User Ownership

Drafts remain in a single Firestore `drafts` collection. Each document's
`ownerId` is the signed-in user's Firebase UID, and every list/read/update/delete
operation is filtered by that UID. No collection change or composite index is
required for this model.

Drafts created before Firebase Auth were owned by a random access-code session
ID and become invisible after Google sign-in. Migrate them once the target user
has signed in at least once:

```bash
cd server

# Preview drafts whose owner is not an existing Firebase Auth user
npm run migrate:draft-owners -- --email=you@example.com --orphaned

# Apply the reassignment
npm run migrate:draft-owners -- --email=you@example.com --orphaned --apply

# Or target one specific old owner ID
npm run migrate:draft-owners -- --email=you@example.com --from=<oldOwnerId> --apply
```

The migration adds `previousOwnerId` and `ownerMigratedAt` audit fields and never
touches drafts owned by another existing Firebase user.

Firestore rules live in `firestore.rules` and deny direct browser access; the
Express API reads and writes with the Admin SDK, which bypasses rules. Deploy the
rules after logging in to the Firebase CLI:

```bash
npx firebase-tools deploy --only firestore:rules
```

## API Behavior

- `GET /api/health` returns server health.
- `POST /api/auth/verify` verifies the optional shared department access code and
  sets an HTTP-only session cookie.
- `GET /api/auth/status` reports whether the caller has a valid Firebase token or
  access-code session.
- `POST /api/auth/logout` invalidates the access-code session and clears the cookie.
- `POST /api/generate` verifies the caller's Firebase ID token (or access-code
  session), validates consent, and sends the draft request to Gemini.
- `GET /api/drafts` lists only drafts owned by the current Firebase UID.
- `POST /api/drafts` creates a draft owned by the current Firebase UID.
- `GET|PATCH|DELETE /api/drafts/:id` reads or mutates a UID-owned draft.

Protected routes accept `Authorization: Bearer <Firebase ID token>`; the frontend
attaches a fresh token automatically. The access-code cookie is only checked when
no bearer token is present.

## Current Limitations

- Individual user accounts come from Google sign-in. The optional shared department
  access code maps to an anonymous, in-memory session rather than a user account.
- Access-code sessions do not survive a backend restart and are not shared across
  server instances. Firebase ID tokens are stateless and do not have this problem.
- Firebase credentials and a live Gemini API key must be configured for real
  generation, token verification, and persistent draft operations.
- Drafts created under an access-code session (random owner ID) are not visible to
  the same person after signing in with Google, because ownership moves to the
  Firebase UID. Use `npm run migrate:draft-owners` in `server/` to reassign them.
- Firestore documents without an `ownerId` field are treated as orphaned by the
  migration script and require the same reassignment.
- Generated text should always be reviewed; the app does not send it automatically.

## Gemini 502 Troubleshooting

If draft generation returns HTTP 502, check the backend terminal for the safe
`providerStatus` or `providerCode` diagnostic. The server does not log the API key,
prompt, or provider's raw error message. Verify that `GEMINI_API_KEY` is a valid
Google AI Studio key, that the selected `GEMINI_MODEL` is available to that key,
and restart the backend after changing `server/.env`. Never paste the API key into
logs, screenshots, or support messages.

## Deploying with Render and Vercel

### Backend on Render

1. Create a Render **Blueprint** from this repository; it reads `render.yaml` and
   creates the Node web service with `/api/health` as its health check.
2. Set `CLIENT_ORIGIN` to the exact deployed Vercel origin, including `https://`
   and without a trailing slash.
3. Enter `GEMINI_API_KEY` and the three Firebase credential values as Render
   environment secrets. Add `ACCESS_CODE` only if you want the fallback sign-in
   method. Do not commit these values.
4. Deploy and confirm `https://<render-service>.onrender.com/api/health` returns
   `{"status":"ok","service":"smartcomm-ai-server"}`.

### Frontend on Vercel

1. Import the same repository into Vercel and set **Root Directory** to `client`.
2. Use the Vite defaults: build command `npm run build`, output directory `dist`.
3. Add the `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`,
   `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, and
   `VITE_FIREBASE_MESSAGING_SENDER_ID` environment variables in Vercel, then
   redeploy. Also add the Vercel domain to Firebase Authentication's authorized
   domains.
4. Production builds use `/api` automatically; `VITE_API_BASE_URL` is only used
   for local development.
5. `client/vercel.json` proxies `/api/*` to the Render API, so the browser uses
   a same-origin access-code cookie. Set Render's `CLIENT_ORIGIN` to the exact
   Vercel production origin and redeploy both services after configuration.

The same-origin proxy avoids Safari and other browsers' restrictions on
third-party cookies between the default `vercel.app` and `onrender.com` domains.

The access-code session store is in-memory: redeploys/restarts invalidate those
sessions, and scaling the Render service to multiple instances can cause
access-code authentication failures. Firebase ID token verification is stateless
and unaffected. Keep one instance unless the fallback session store is moved to a
shared durable store. Also rotate any access code that may have appeared in
earlier repository history before deploying.
