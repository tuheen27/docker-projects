# Codebase Separation Guide: Frontend & Backend

This guide outlines how to split the unified **Helping Hand** codebase into two independent, modular folders: `frontend` and `backend`. This decoupled architecture is the industry standard for production deployments, enabling independent scaling, simplified CI/CD pipelines, and clean separation of concerns.

---

## 📂 Separated Directory Structure

Below is the recommended folder layout for your separated repository:

```text
helping-hand-separated/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   │   └── recipe.controller.ts
│   │   ├── services/
│   │   │   └── chef.service.ts
│   │   ├── config/
│   │   │   └── db.ts
│   │   └── index.ts
│   ├── .env
│   ├── tsconfig.json
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── RecipeDisplay.tsx
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── .env
│   ├── index.html
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── package.json
```

---

## 🧠 Part 1: The Backend (Node.js/Express)

The backend handles core algorithmic routing, local LLM proxies, Gemini API communication, and database management, exposing structured REST API endpoints.

### `backend/package.json`
```json
{
  "name": "helping-hand-backend",
  "version": "1.0.0",
  "private": true,
  "main": "dist/index.js",
  "scripts": {
    "build": "tsc",
    "start": "node dist/index.js",
    "dev": "ts-node-dev --respawn --transpile-only src/index.ts"
  },
  "dependencies": {
    "@google/genai": "^2.4.0",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "xlsx": "^0.18.5"
  },
  "devDependencies": {
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/node": "^20.11.24",
    "ts-node-dev": "^2.0.0",
    "typescript": "^5.3.3"
  }
}
```

### `backend/src/index.ts`
```typescript
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable Cross-Origin Resource Sharing for your Frontend URL
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true
}));

app.use(express.json());

// In-Memory Recipe Cache
const recipeCache = new Map<string, any>();

// Recipe endpoint mimicking your local LLM proxy rules
app.post("/api/recipe", async (req, res) => {
  const { ingredients, lang } = req.body;

  if (!ingredients || !Array.isArray(ingredients) || ingredients.length === 0) {
    return res.status(400).json({ error: "Please select ingredients." });
  }

  const sortedIngredients = [...ingredients].map(x => x.trim().toLowerCase()).sort();
  const cacheKey = `${sortedIngredients.join(",")}:${lang}`;

  // Check cache first
  if (recipeCache.has(cacheKey)) {
    return res.json({ recipe: recipeCache.get(cacheKey), cached: true });
  }

  // LLM Logic (Local LLM URL vs official Gemini API)
  const localLlmUrl = process.env.LOCAL_LLM_URL;
  if (localLlmUrl) {
    try {
      const response = await fetch(`${localLlmUrl}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: process.env.LOCAL_LLM_MODEL || "gemma2",
          messages: [
            { role: "system", content: "You are a traditional Indian Head Chef." },
            { role: "user", content: `Generate JSON recipe matching the schema for ${ingredients.join(", ")} in ${lang}` }
          ],
          response_format: { type: "json_object" }
        })
      });

      const data = await response.json();
      const recipe = JSON.parse(data.choices[0].message.content);
      recipeCache.set(cacheKey, recipe);
      return res.json({ recipe, isLocalLlm: true });
    } catch (e) {
      // Fallback
      return res.status(500).json({ error: "Local LLM unreachable." });
    }
  }

  // Gemini API Flow...
  res.json({ message: "Gemini / Fallback result goes here" });
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
```

---

## 🎨 Part 2: The Frontend (React/Vite with Tailwind)

The frontend is a lightweight Single Page Application (SPA). It communicates with the backend via fetch requests.

### `frontend/package.json`
```json
{
  "name": "helping-hand-frontend",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "clsx": "^2.1.0",
    "lucide-react": "^0.344.0",
    "motion": "^10.16.2",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "tailwind-merge": "^2.2.1"
  },
  "devDependencies": {
    "@types/react": "^18.2.56",
    "@types/react-dom": "^18.2.19",
    "@vitejs/plugin-react": "^4.2.1",
    "autoprefixer": "^10.4.18",
    "postcss": "^8.4.35",
    "tailwindcss": "^3.4.1",
    "typescript": "^5.2.2",
    "vite": "^5.1.4"
  }
}
```

### `frontend/src/App.tsx` (Decoupled Recipe Request Pattern)
```typescript
import React, { useState } from "react";

// Accessing Backend API URL defined in .env
const BACKEND_API_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

export default function App() {
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [direction, setDirection] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchRecipe = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${BACKEND_API_URL}/api/recipe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingredients, lang: "English" })
      });
      const data = await response.json();
      setDirection(data.recipe);
    } catch (err) {
      console.error("Unable to contact backend:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <h1 className="text-2xl font-bold text-slate-800">My Culinary Station</h1>
      {/* Selection UI items and actions go here */}
      <button onClick={fetchRecipe} disabled={loading} className="mt-4 px-4 py-2 bg-emerald-600 text-white rounded-md">
        {loading ? "Chef is cooking..." : "Generate Gourmet Recipe"}
      </button>
    </div>
  );
}
```

---

## ⚡ Deployment & Hosting Recommendations

A clean 2-folder codebase allows you to deploy to target-friendly hosts easily:

| Environment | Frontend (`/frontend`) | Backend (`/backend`) |
| :--- | :--- | :--- |
| **Vercel / Netlify / Firebase Hosting** | Jamstack Static hosting (Direct hook to `/frontend`) | Not recommended (better suited for static pages) |
| **Render / Heroku / Railway** | Node static service or custom server | Decoupled background service running node.js / PostgreSQL container |
| **Docker / AWS ECS / Google Cloud Run** | Dockerized Alpine-Nginx Container | Dockerized Express TS image with private secrets mapping |
