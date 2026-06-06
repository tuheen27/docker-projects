# Helping Hand — AI Cooking Assistant & Pantry Ledger

**Helping Hand** is a sleek, beautiful full-stack application designed to help you cook delicious Indian recipes based on elements currently available in your kitchen stock. It features a curated checkable pantry list, a dynamic interactive step-by-step cooking progress system, and logs all generated recipes inside a persistent Excel spreadsheet ledger.

---

## 🚀 How to Run "Helping Hand" on Your Local System

Follow these simple steps to install dependencies, configure your environment, and boot up the development servers on your computer:

### 1. Prerequisites
Make sure you have **Node.js** installed on your workstation. We recommend **Node.js v18 or higher**.
- You can check your version by running:
  ```bash
  node -v
  ```

### 2. Install Dependencies
Open a terminal in the root folder of the downloaded project and run the standard package installer:
```bash
npm install
```
This downloads all necessary modules, including:
- **Express & Vite** for the full-stack server
- **@google/genai** for the Gemini model integration
- **xlsx** for physical spreadsheet logging
- **Lucide React** for custom kitchen vector iconography

### 3. Setup Your Environment Secrets
The application uses the official **Google Gemini API** to generate chef-quality recipe guides. 

1. Duplicate the `.env.example` file and rename it to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Open the new `.env` file in your favorite text editor.
3. Configure your **Gemini API Key**:
   ```env
   GEMINI_API_KEY="your_actual_google_gemini_api_key_here"
   ```
   *Note: If you don't have an API key, get one for free at the [Google AI Studio Console](https://aistudio.google.com/).*

4. *(Optional)* If you decide to connect S3 bucket uploads later, populate the AWS keys. If left blank, the app will gracefully run offline, storing everything in your local `cooking_history.xlsx` workbook on your disk!

### 4. Boot the Application
Run the unified development script:
```bash
npm run dev
```

This runs `server.ts` directly with pre-bundled type-stripping via `tsx`.

Once initialized, open your browser and navigate to:
👉 **[http://localhost:3000](http://localhost:3000)**

---

## 🗄️ Where is My Logged Data Stored?

- **Local Excel Ledger:** The moment you click **Get Recipe**, the Express backend builds and appends a record to **`cooking_history.xlsx`** directly inside your project's root folder.
- **Viewing & Editing:** You can open this `.xlsx` file natively in Microsoft Excel, Google Sheets, or LibreOffice! It updates incrementally and dynamically without overwriting old submissions.
- **Ledger Audits:** You can download it directly from the "Saved Ledger" or "Download Excel Report" buttons in the app's browser interface.
