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

Copy the example environment file:

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:
1. **Access Code:** Set `ACCESS_CODE` to a secret code you will enter in the UI to unlock the app (e.g. `SMARTCOMM-DEPT-2026`).
2. **Google Gemini API Key:**
   - Go to [Google AI Studio](https://aistudio.google.com/) and copy your API key.
   - Paste it into `GEMINI_API_KEY=...` in `server/.env`.
   - Keep `GEMINI_MODEL=gemini-2.5-flash` (or change to another supported Gemini model).
3. **Firebase Firestore (Service Account):**
   - Open the [Firebase Console](https://console.firebase.google.com/) and select your project.
   - Ensure **Firestore Database** is created (in Native mode).
   - Go to **Project Settings** (gear icon) → **Service accounts** → **Generate new private key**.
   - Save the downloaded JSON file as `server/serviceAccountKey.json` (this file is already ignored by `.gitignore`).
   - Confirm `FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json` is set in `server/.env`.

### 2. Configure the Frontend (`client/.env`)

```bash
cp client/.env.example client/.env
```

The default `VITE_API_BASE_URL=http://localhost:5000/api` matches the local Express server.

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
- **Frontend production build:** `npm --prefix client run build`
