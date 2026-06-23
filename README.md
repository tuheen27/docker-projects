# Helping Hand

Helping Hand is a split full-stack cooking assistant with two source folders only:

- [backend/](backend/) for the Express + recipe generation API
- [frontend/](frontend/) for the React + Vite UI

It helps users pick pantry ingredients, generate Indian recipes, and save each recipe request into an Excel history file.

## Quick Start

Use this as a first-time setup checklist.

- [ ] Install backend dependencies
  ```bash
  cd backend
  npm install
  ```
- [ ] Install frontend dependencies
  ```bash
  cd ../frontend
  npm install
  ```
- [ ] Start the app in development mode
  ```bash
  cd ../backend
  npm run dev
  ```
- [ ] Open the app
  - http://localhost:3000

## Project Layout

```text
helping-hand/
├── backend/
│   ├── package.json
│   ├── server.ts
│   └── tsconfig.json
└── frontend/
    ├── package.json
    ├── vite.config.ts
    ├── tsconfig.json
    └── src/
        ├── App.tsx
        ├── main.tsx
        ├── index.css
        └── types.ts
```

## What Each Folder Does

### Backend

The backend is the runtime server. It:

- serves the app in development with Vite middleware
- builds and returns recipe suggestions
- stores recipe history in `cooking_history.xlsx`
- exposes API routes for history and downloads

### Frontend

The frontend is the user interface. It:

- shows the ingredient selection experience
- lets the user switch English/Bengali
- fetches history from the backend
- renders recipe results and the cooking ledger UI

## Available Scripts

### backend/

- `npm run dev` starts the full app in development mode on port `3000`
- `npm run build` bundles the server into `backend/dist/server.cjs`
- `npm start` runs the production server
- `npm run lint` type-checks the backend

### frontend/

- `npm run dev` starts the UI-only Vite dev server
- `npm run build` builds the frontend into `frontend/dist`
- `npm run preview` previews the frontend build
- `npm run lint` type-checks the frontend

## Recommended Run Modes

<details>
<summary><strong>Development mode</strong></summary>

This is the fastest way to work on the app.

1. Install dependencies in both folders.
2. Run `npm run dev` from [backend/](backend/).
3. Open http://localhost:3000.
4. Edit the UI inside [frontend/src/App.tsx](frontend/src/App.tsx) and the server inside [backend/server.ts](backend/server.ts).

</details>

<details>
<summary><strong>Production mode</strong></summary>

Use this to verify the split build works end to end.

1. Build the frontend:
   ```bash
   cd frontend
   npm run build
   ```
2. Build the backend:
   ```bash
   cd ../backend
   npm run build
   ```
3. Start the backend:
   ```bash
   npm start
   ```
4. Open http://localhost:3000 or the port you set in `PORT`.

</details>

## Environment Variables

Set these before starting the backend if you want recipe generation to use external services.

- `PORT` controls the server port, default `3000`
- `GEMINI_API_KEY` enables Gemini-backed recipe generation
- `LOCAL_LLM_URL` points the backend to a local OpenAI-compatible server
- `LOCAL_LLM_MODEL` sets the model name used for local LLM calls

PowerShell example:

```powershell
$env:GEMINI_API_KEY="your-key"
$env:LOCAL_LLM_URL="http://localhost:11434/v1"
$env:LOCAL_LLM_MODEL="gemma2"
cd backend
npm run dev
```

<details>
<summary><strong>Local LLM setup</strong></summary>

Use this if you want Helping Hand to generate recipes from a local model instead of Gemini.

### How it works

- The backend sends a request to an OpenAI-compatible endpoint at `/chat/completions`
- The response must be valid JSON matching the recipe schema
- If the local model fails, the backend falls back to the built-in rule-based recipe generator

### Ollama

1. Install and start [Ollama](https://ollama.com/).
2. Pull a model, for example:
  ```bash
  ollama pull gemma2
  ```
3. Set these environment variables in the backend shell:
  ```powershell
  $env:LOCAL_LLM_URL="http://localhost:11434/v1"
  $env:LOCAL_LLM_MODEL="gemma2"
  ```
4. Start the backend from [backend/](backend/).

### LM Studio

1. Install and launch [LM Studio](https://lmstudio.ai/).
2. Open the local server panel and start the server.
3. Set these environment variables in the backend shell:
  ```powershell
  $env:LOCAL_LLM_URL="http://localhost:1234/v1"
  $env:LOCAL_LLM_MODEL="gemma2"
  ```
4. Start the backend from [backend/](backend/).

### Recommended models

- `gemma2`
- `llama3.1`
- `qwen2.5`

</details>

## API Overview

The backend exposes these routes:

- `GET /api/status` returns basic service status
- `GET /api/history` returns saved recipe history
- `GET /api/history/download` downloads the Excel history file
- `POST /api/recipe` generates a recipe from selected ingredients

Example request:

```bash
curl -X POST http://localhost:3000/api/recipe \
  -H "Content-Type: application/json" \
  -d '{"ingredients":["Paneer","Tomato","Onion"],"language":"English"}'
```

## What New Developers Should Edit

- UI work belongs in [frontend/src/App.tsx](frontend/src/App.tsx)
- Shared data types belong in [frontend/src/types.ts](frontend/src/types.ts)
- API and recipe logic belong in [backend/server.ts](backend/server.ts)
- Frontend build and Vite settings belong in [frontend/vite.config.ts](frontend/vite.config.ts)

## Troubleshooting

- If the app does not start, confirm both folders have run `npm install`.
- If you see missing dependency errors, rebuild the folder that owns the missing package.
- If the production app 404s, make sure the frontend build was created before starting the backend.
- If the history file is empty, generate one recipe first.

## Notes For Contributors

- Keep the repository root minimal.
- Do not reintroduce root-level app files unless the project is moved back to a monolith.
- The source of truth is now the two folders: backend and frontend.
