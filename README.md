# SmartComm AI

An AI-assisted professional email, notice, reminder, and short-message generator for a college department. Built with React (Vite + Tailwind CSS), Node.js + Express, Google Gemini API (`@google/genai`), and Firebase Firestore (`firebase-admin`).

> **Manual Review Guardrail:** SmartComm AI generates and stores drafts for review and editing only. It **never** sends emails or messages automatically.

---

## Project Structure

```text
AI_Tools_Final_Project/
├── client/                  # React + Vite + Tailwind CSS frontend
│   ├── .env.example
│   └── src/
│       ├── components/      # AccessGate, Navbar, CommunicationForm, DraftEditor, SavedDraftsPage
│       ├── constants/       # Audiences, formats, tones, predefined categories
│       └── services/        # API client (api.js)
└── server/                  # Node.js + Express backend
    ├── .env.example
    ├── src/
    │   ├── config/          # gemini.js, firebase.js
    │   ├── middleware/      # authMiddleware.js, rateLimiter.js, errorHandler.js
    │   ├── routes/          # generateRoutes.js, draftRoutes.js
    │   └── services/        # promptBuilder.js, geminiService.js, draftService.js
    └── tests/               # Node built-in unit tests
```

---

## Setup & Configuration

### 1. Configure the Backend (`server/.env`)

Create `server/.env` with the variables below:
1. **Access Code:** Set `ACCESS_CODE` to a unique secret code you will enter in the UI to unlock the app.
2. **Google Gemini API Key:**
   - Go to [Google AI Studio](https://aistudio.google.com/) and copy your API key.
   - Paste it into `GEMINI_API_KEY=...` in `server/.env`.
   - Keep `GEMINI_MODEL=gemini-3.5-flash-lite` (or change to another supported Gemini model).
3. **Firebase Firestore (Service Account):**
   - Open the [Firebase Console](https://console.firebase.google.com/) and select your project.
   - Ensure **Firestore Database** is created (in Native mode).
   - Go to **Project Settings** (gear icon) → **Service accounts** → **Generate new private key**.
   - Save the downloaded JSON file as `server/serviceAccountKey.json` (this file is already ignored by `.gitignore`).
   - Confirm `FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json` is set in `server/.env`.

### 2. Configure the Frontend (`client/.env`)

Create `client/.env` when a non-default API URL is needed:

```dotenv
VITE_API_BASE_URL=http://localhost:5000/api
```

If omitted, the frontend uses `http://localhost:5000/api`.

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

Open `http://localhost:5173` in your browser and enter your `ACCESS_CODE`.

---

## Verification

- **Backend unit tests:** `npm --prefix server test`
- **Frontend unit tests:** `npm --prefix client test`
- **Frontend production build:** `npm --prefix client run build`

The test suite covers frontend form/save validation, backend draft payload validation,
Firestore error mapping, the six-part prompt structure, Gemini consent, and five
representative communication scenarios. Unit tests do not call a live Gemini account.

## API Behavior

- `GET /api/health` returns server health.
- `POST /api/auth/verify` verifies the shared department access code and sets an
  HTTP-only session cookie.
- `GET /api/auth/status` reports whether the current server session is valid.
- `POST /api/auth/logout` invalidates the current session and clears the cookie.
- `POST /api/generate` validates and sends a consented draft request to Gemini.
- `GET /api/drafts` lists only drafts owned by the current session.
- `POST /api/drafts` creates a session-owned draft.
- `GET|PATCH|DELETE /api/drafts/:id` reads or mutates a session-owned draft.

## Current Limitations

- Authentication is a shared department access code plus an in-memory opaque browser
  session, not individual user accounts.
- Sessions do not survive a backend restart and are not shared across server instances.
- Firebase credentials and a live Gemini API key must be configured for real
  generation and persistent draft operations.
- Existing Firestore drafts that do not contain the new `ownerId` field are not
  visible to new session-owned clients and require an authorized migration/cleanup.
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
3. Enter `ACCESS_CODE`, `GEMINI_API_KEY`, and the three Firebase credential values
   as Render environment secrets. Do not commit these values.
4. Deploy and confirm `https://<render-service>.onrender.com/api/health` returns
   `{"status":"ok","service":"smartcomm-ai-server"}`.

### Frontend on Vercel

1. Import the same repository into Vercel and set **Root Directory** to `client`.
2. Use the Vite defaults: build command `npm run build`, output directory `dist`.
3. Add `VITE_API_BASE_URL` as a Vercel environment variable with the Render API
   base URL, for example `https://<render-service>.onrender.com/api`.
4. Redeploy after setting the variable. Set Render's `CLIENT_ORIGIN` to the
   resulting Vercel production origin.

The API uses credentialed cross-origin requests. Production sessions require
HTTPS and `SameSite=None; Secure`; some browsers may restrict third-party cookies
between default `vercel.app` and `onrender.com` domains. For reliable browser
sessions, use custom frontend/API domains under the same registrable domain and
set `CLIENT_ORIGIN` to the frontend origin.

The current session store is in-memory: redeploys/restarts invalidate sessions,
and scaling the Render service to multiple instances can cause authentication
failures. Keep one instance unless session storage is moved to a shared durable
store. Also rotate any access code that may have appeared in earlier repository
history before deploying.
