# FlowAI

**FlowAI** is a distraction-free, pastel-themed reading platform designed for readers following English-language artificial intelligence and technology literature. It pairs clean editorial typography with instant, double-click contextual English-to-Turkish translations and a personal vocabulary notebook synced via Firebase.

---

## Features

- **Curated AI Article Feed**: Starts with 5 curated English AI/tech articles across categories (*Modeller*, *Ajanlar*, *Mimari*, *Sistemler*) with Turkish summaries and category filtering.
- **Custom Text Import**: Add your own English articles or technical excerpts directly into your library using the **Metin Ekle** modal.
- **Distraction-Free Reader**: Focused `Lora` serif reading view (`/read/:id`) featuring adjustable text sizing, reading progress tracking, and read-state toggles.
- **Double-Click Contextual Translation**: Double-click any English word while reading to open a floating pastel tooltip right above the selection with:
  - Contextual Turkish translation (1–3 words)
  - Grammatical & domain label
  - Concise contextual definition tailored to the surrounding sentence
  - Practical AI/engineering usage note
- **Personal Vocabulary Notebook (`/vocabulary`)**: Save words directly from the translation tooltip with their sentence context and source article link.
- **Guest Mode & Cloud Sync**: Works immediately in the browser via `localStorage`, or sign in with Google (Firebase Auth) to sync vocabulary, read progress, and custom articles in real time across devices using Cloud Firestore (including automatic one-time migration of guest data on sign-in).

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, React Router v7
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`) with custom pastel theme tokens
- **Icons**: Lucide React
- **Backend**: Express (`server.ts`) serving `/api/translate` and Vite middleware in development / static `dist/` in production
- **AI Integration**: `@google/genai` SDK (server-side structured JSON generation)
- **Database & Auth**: Firebase Authentication (Google Sign-In) & Cloud Firestore

---

## Design System

Defined in `src/index.css`:

| Token | Hex | Purpose |
| --- | --- | --- |
| `--color-flow-bg` | `#FFF9FB` | Primary background |
| `--color-flow-pink` | `#FFB3C6` | Primary accent & alerts |
| `--color-flow-blue` | `#BAE6FD` | Info & translation accents |
| `--color-flow-green` | `#BBF7D0` | Success & reading completion |
| `--color-flow-lilac` | `#E9D5FF` | AI highlight & borders |
| `--color-flow-text-dark` | `#222633` | Primary ink |
| `--color-flow-text-light` | `#5C6475` | Secondary metadata ink |

- **Headings & UI**: `Plus Jakarta Sans`
- **Article Body**: `Lora`

---

## Project Structure

```text
.
├── index.html                  # HTML entry, favicon & Google Fonts (Plus Jakarta Sans, Lora)
├── server.ts                   # Express server + /api/translate endpoint + Vite/static serving
├── firestore.rules             # Firestore security rules (owner-only access & schema checks)
├── firebase-blueprint.json     # Firestore data schema blueprint
├── firebase-applet-config.json # Firebase client configuration & Firestore database ID
├── eslint.config.js            # ESLint config for Firestore security rules validation
├── public/                     # Static assets & favicon assets
└── src/
    ├── App.tsx                 # Root router & ErrorBoundary setup
    ├── index.css               # Tailwind v4 theme variables & base styles
    ├── firebase.ts             # Firebase App, Auth, and Firestore initialization
    ├── components/             # Header, ArticleCard, TranslationTooltip, CustomArticleModal
    ├── context/                # ReadingContext (hybrid localStorage + Firestore state)
    ├── data/                   # Curated starter English AI articles
    ├── pages/                  # HomePage, ReaderPage, VocabularyPage
    ├── services/               # Client translation API helper
    └── types/                  # TypeScript domain types
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 22`
- A **Gemini API Key** (`GEMINI_API_KEY`) for `/api/translate`
- A configured **Firebase project** with Authentication (Google provider) and Firestore enabled (`firebase-applet-config.json`)

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env` file in the project root (see `.env.example`):

```env
GEMINI_API_KEY="your_gemini_api_key"
APP_URL="http://localhost:3000"
```

> **Security Note**: `GEMINI_API_KEY` is read exclusively on the server in `server.ts` and is never exposed to the browser bundle.

### Development

Starts the Express server with Vite middleware on port `3000`:

```bash
npm run dev
```

### Production Build & Start

Build the frontend bundle into `dist/` and run the production server:

```bash
npm run build
npm start
```

### Type Check & Rules Validation

```bash
# TypeScript check
npm run lint

# Validate Firestore security rules
npx eslint firestore.rules
```

---

## API Reference

### `POST /api/translate`

Translates an English word or short term into Turkish using the surrounding sentence and article title for technical context.

**Request Body:**

```json
{
  "word": "quantization",
  "sentence": "Structured quantization compresses neural network weights...",
  "articleTitle": "Low-Latency Multimodal Inference Through Structured Quantization"
}
```

**Response (`200 OK`):**

```json
{
  "word": "quantization",
  "translation": "Kuantizasyon",
  "partOfSpeech": "İsim · Yapay Zeka",
  "contextualMeaning": "Yapay sinir ağı ağırlıklarını daha düşük bit hassasiyetine sıkıştırma tekniği.",
  "exampleNote": "Model boyutunu küçültüp çıkarım hızını artırmak için kullanılır."
}
```

---

## License

Licensed under the Apache License, Version 2.0. See source file headers for details.
