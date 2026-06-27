<div align="center">

# 🍛 Helping Hand

**Your AI-powered Indian cooking companion**

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![Express](https://img.shields.io/badge/Express-4-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com)

*Pick your pantry ingredients → get a personalized Indian recipe → save your cooking history*

---

[✨ Features](#-features) · [🚀 Quick Start](#-quick-start) · [🏗 Architecture](#-architecture) · [⚙️ Configuration](#%EF%B8%8F-configuration) · [📡 API](#-api-reference) · [🤖 Local LLM](#-local-llm-setup)

</div>

---

## ✨ Features

| Feature | Description |
|---|---|
| 🧅 **Ingredient Picker** | Select from pantry items to build your recipe request |
| 🍲 **AI Recipe Generation** | Powered by Gemini API or a local Ollama model |
| 🌐 **Bilingual Support** | Switch between English and Bengali (বাংলা) |
| 📊 **Cooking History** | Every recipe saved automatically to an Excel ledger |
| 📥 **Download History** | Export your full cooking history as `.xlsx` |
| 🔄 **Fallback Engine** | Rule-based recipes when no LLM is configured |

---

## 🚀 Quick Start

> **Prerequisites:** Node.js 18+, npm

```bash
# 1. Clone the repo
git clone https://github.com/your-username/helping-hand.git
cd helping-hand

# 2. Install backend dependencies
cd backend && npm install

# 3. Install frontend dependencies
cd ../frontend && npm install

# 4. Start the app (runs both frontend & backend via Vite middleware)
cd ../backend && npm run dev
```

🎉 Open **http://localhost:3000** and start cooking!

---

## 🏗 Architecture

Helping Hand is a **split full-stack** app — two self-contained folders, no root-level source files.

```
helping-hand/
├── 📁 backend/              ← Express API + recipe engine
│   ├── server.ts            ← Entry point, routes, LLM integration
│   ├── package.json
│   └── tsconfig.json
│
└── 📁 frontend/             ← React + Vite UI
    ├── src/
    │   ├── App.tsx           ← Main UI (ingredient picker, recipe display)
    │   ├── types.ts          ← Shared TypeScript types
    │   ├── main.tsx
    │   └── index.css
    ├── vite.config.ts
    └── package.json
```

### How the layers connect

```
Browser (port 3000)
     │
     ▼
Express Server  ──── dev mode ──→  Vite Middleware (SSR frontend)
     │
     ├── GET  /api/status          → health check
     ├── GET  /api/history         → recipe log (JSON)
     ├── GET  /api/history/download → Excel file download
     └── POST /api/recipe          → generate recipe
              │
              ├── Gemini API  (if GEMINI_API_KEY is set)
              ├── Local LLM   (if LOCAL_LLM_URL is set)
              └── Rule-based fallback (always available)
```

---

## ⚙️ Configuration

All config lives in environment variables — no config files to edit.

| Variable | Default | Description |
|---|---|---|
| `PORT` | `8080` | Backend server port |
| `GEMINI_API_KEY` | — | Enables Google Gemini recipe generation |
| `LOCAL_LLM_URL` | — | Points to a local OpenAI-compatible server |
| `LOCAL_LLM_MODEL` | — | Model name for local LLM calls |

### Set variables (PowerShell)

```powershell
$env:GEMINI_API_KEY = "your-key-here"
cd backend
npm run dev
```

### Set variables (Linux / macOS)

```bash
export GEMINI_API_KEY="your-key-here"
cd backend
npm run dev
```

---

## 🤖 Local LLM Setup

Run Helping Hand fully offline using [Ollama](https://ollama.com) or [LM Studio](https://lmstudio.ai) — no API key required.

<details>
<summary><b>🦙 Ollama</b></summary>

```bash
# 1. Install Ollama from https://ollama.com
# 2. Pull a model
ollama pull gemma3:4b

# 3. Set env vars and start
export LOCAL_LLM_URL="http://localhost:11434/v1"
export LOCAL_LLM_MODEL="gemma3:4b"
cd backend && npm run dev
```

</details>

<details>
<summary><b>🎛 LM Studio</b></summary>

```bash
# 1. Install LM Studio from https://lmstudio.ai
# 2. Load a model and start the local server from the UI

# 3. Set env vars and start
export LOCAL_LLM_URL="http://localhost:1234/v1"
export LOCAL_LLM_MODEL="gemma2"
cd backend && npm run dev
```

</details>

### Recommended models

| Model | Good for |
|---|---|
| `gemma3:4b` | Fast, light, great recipe quality |
| `llama3.1` | More detailed instructions |
| `qwen2.5` | Multilingual (helpful for Bengali mode) |

> **Fallback:** If the LLM call fails, the backend automatically falls back to the built-in rule-based recipe engine.

---

## 📡 API Reference

### `POST /api/recipe`

Generate a recipe from selected ingredients.

```bash
curl -X POST http://localhost:3000/api/recipe \
  -H "Content-Type: application/json" \
  -d '{"ingredients": ["Paneer", "Tomato", "Onion"], "language": "English"}'
```

**Request body**

```json
{
  "ingredients": ["Paneer", "Tomato", "Onion"],
  "language": "English"
}
```

---

### `GET /api/history`

Returns the full recipe history as JSON.

```bash
curl http://localhost:3000/api/history
```

---

### `GET /api/history/download`

Downloads `cooking_history.xlsx` — the full Excel cooking ledger.

---

### `GET /api/status`

Basic health check.

```bash
curl http://localhost:3000/api/status
```

---

## 🖥 Run Modes

<details>
<summary><b>⚡ Development (recommended)</b></summary>

Runs both frontend and backend from a single terminal via Vite middleware.

```bash
cd backend
npm run dev
# → Open http://localhost:3000
```

Hot-reload is active for both `App.tsx` and `server.ts`.

</details>

<details>
<summary><b>🏭 Production</b></summary>

Build both layers, then serve from the backend alone.

```bash
# Build frontend
cd frontend && npm run build

# Build backend
cd ../backend && npm run build

# Serve
npm start
# → Open http://localhost:8080
```

</details>

---

## 🛠 Available Scripts

### `backend/`

| Command | What it does |
|---|---|
| `npm run dev` | Starts full app (frontend + backend) on port `3000` |
| `npm run build` | Bundles server → `backend/dist/server.cjs` |
| `npm start` | Runs the production server |
| `npm run lint` | Type-checks the backend |

### `frontend/`

| Command | What it does |
|---|---|
| `npm run dev` | Starts UI-only Vite dev server on port `5173` |
| `npm run build` | Builds frontend → `frontend/dist` |
| `npm run preview` | Previews the production build |
| `npm run lint` | Type-checks the frontend |

---

## 🐛 Troubleshooting

| Problem | Fix |
|---|---|
| App won't start | Run `npm install` in both `backend/` and `frontend/` |
| Missing dependency errors | Rebuild the folder that owns the missing package |
| Production app returns 404 | Build the frontend before starting the backend |
| History file is empty | Generate at least one recipe first |
| Local LLM not responding | Check that Ollama/LM Studio is running before the backend |

---

## 🤝 Contributing

- UI changes → `frontend/src/App.tsx`
- Shared types → `frontend/src/types.ts`
- API & recipe logic → `backend/server.ts`
- Vite/build config → `frontend/vite.config.ts`
- Keep the **repository root minimal** — no root-level app files

---

<div align="center">

Made with ❤️ and a lot of curry

</div>
