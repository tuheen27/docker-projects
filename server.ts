import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import * as XLSX_MODULE from "xlsx";
const XLSX = (XLSX_MODULE as any).default || XLSX_MODULE;
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

let resolvedFilename = "";
let resolvedDirname = "";

try {
  resolvedFilename = fileURLToPath(import.meta.url);
  resolvedDirname = path.dirname(resolvedFilename);
} catch (e) {
  // Use CommonJS globals when bundled as CJS
  resolvedFilename = __filename;
  resolvedDirname = __dirname;
}

const app = express();
const PORT = 3000;

app.use(express.json());

// S3 Setup
const s3Client = process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
  ? new S3Client({
      region: process.env.AWS_REGION || "us-east-1",
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    })
  : null;

// Excel file path
const historyFilePath = path.join(process.cwd(), "cooking_history.xlsx");

// Helper to append to Excel
function appendRecordToExcel(record: {
  id: string;
  timestamp: string;
  ingredients: string;
  recipeName: string;
  prepTime: string;
  cookTime: string;
  chefTips: string;
}) {
  let wb: any;
  let ws: any;
  let rows: any[] = [];

  if (fs.existsSync(historyFilePath)) {
    try {
      wb = XLSX.readFile(historyFilePath);
      ws = wb.Sheets["History"] || wb.Sheets[wb.SheetNames[0]];
      rows = XLSX.utils.sheet_to_json(ws);
    } catch (e) {
      console.error("Error reading existing Excel file, creating a new workbook:", e);
      wb = XLSX.utils.book_new();
    }
  } else {
    wb = XLSX.utils.book_new();
  }

  // Map to column friendly structure if not already keys
  rows.push({
    "Submission ID": record.id,
    "Date & Time": record.timestamp,
    "Selected Ingredients": record.ingredients,
    "Suggested Recipe": record.recipeName,
    "Prep Time": record.prepTime,
    "Cook Time": record.cookTime,
    "Chef Secret / Tips": record.chefTips
  });

  // Convert array back to sheet
  const newWs = XLSX.utils.json_to_sheet(rows);
  
  // Set column widths
  newWs['!cols'] = [
    { wch: 15 }, // ID
    { wch: 25 }, // Timestamp
    { wch: 40 }, // Ingredients
    { wch: 30 }, // Recipe
    { wch: 12 }, // Prep
    { wch: 12 }, // Cook
    { wch: 50 }, // Tips
  ];

  // Clean and set sheets
  if (wb.SheetNames.includes("History")) {
    wb.Sheets["History"] = newWs;
  } else {
    XLSX.utils.book_append_sheet(wb, newWs, "History");
  }

  XLSX.writeFile(wb, historyFilePath);
}

// Helper to upload to S3
async function uploadHistoryToS3(key: string): Promise<string> {
  if (!s3Client || !process.env.AWS_S3_BUCKET) {
    throw new Error("AWS credentials or S3 bucket variables not fully configured.");
  }

  const fileBuffer = fs.readFileSync(historyFilePath);
  const command = new PutObjectCommand({
    Bucket: process.env.AWS_S3_BUCKET,
    Key: key,
    Body: fileBuffer,
    ContentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  await s3Client.send(command);
  const region = process.env.AWS_REGION || "us-east-1";
  return `https://${process.env.AWS_S3_BUCKET}.s3.${region}.amazonaws.com/${key}`;
}

// ── GET S3 & KITCHEN STATUS ──
app.get("/api/status", (req, res) => {
  res.json({
    s3Active: !(!s3Client || !process.env.AWS_S3_BUCKET),
    s3Bucket: process.env.AWS_S3_BUCKET || ""
  });
});

// ── GET HISTORY ──
app.get("/api/history", (req, res) => {
  if (!fs.existsSync(historyFilePath)) {
    return res.json({ history: [] });
  }
  try {
    const wb = XLSX.readFile(historyFilePath);
    const ws = wb.Sheets["History"];
    if (!ws) {
      return res.json({ history: [] });
    }
    const rows = XLSX.utils.sheet_to_json(ws);
    // Return them formatted nicely for client view
    const history = rows.map((r: any) => ({
      id: r["Submission ID"] || "N/A",
      timestamp: r["Date & Time"] || "N/A",
      ingredients: r["Selected Ingredients"] ? r["Selected Ingredients"].split(", ") : [],
      recipeName: r["Suggested Recipe"] || "N/A",
      prepTime: r["Prep Time"] || "0 mins",
      cookTime: r["Cook Time"] || "0 mins",
      chefTip: r["Chef Secret / Tips"] || "Enjoy your meal!"
    }));
    res.json({ history });
  } catch (error: any) {
    console.error("Error reading history from Excel:", error);
    res.status(500).json({ error: "Failed to read history data." });
  }
});

// ── DOWNLOAD EXCEL DIRECTLY ──
app.get("/api/history/download", (req, res) => {
  if (!fs.existsSync(historyFilePath)) {
    return res.status(404).send("No history file has been created yet. Generate a recipe to start your ledger!");
  }
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader(
    "Content-Disposition",
    "attachment; filename=Helping_Hand_Cooking_History.xlsx"
  );
  const fileStream = fs.createReadStream(historyFilePath);
  fileStream.pipe(res);
});

// ── AI ASSISTANT & RECIPE RESPONSE ──
app.post("/api/recipe", async (req, res) => {
  const { ingredients, language } = req.body;
  const lang = language === "Bengali" ? "Bengali" : "English";
  
  if (!ingredients || !Array.isArray(ingredients) || ingredients.length === 0) {
    return res.status(400).json({ error: "Please select at least one ingredient to seek culinary guidance." });
  }

  const hasApiKey = !!process.env.GEMINI_API_KEY;
  if (!hasApiKey) {
    return res.status(503).json({ 
      error: "Gemini API key is missing. Please configuration your GEMINI_API_KEY inside Settings > Secrets." 
    });
  }

  try {
    const googleAI = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const ingredientsString = ingredients.join(", ");
    
    // Schema definition for Structured Output
    const recipeSchema = {
      type: Type.OBJECT,
      properties: {
        recipeName: { 
          type: Type.STRING, 
          description: "A gorgeous, traditional, appetizing title of the Indian dish (e.g. 'Paneer Kadai', 'Aloo Gobi Shahi'). Make sure this is in the selected language." 
        },
        prepTime: { 
          type: Type.STRING, 
          description: "Estimated preparation time, e.g., '15 mins' or '১৫ মিনিট'." 
        },
        cookTime: { 
          type: Type.STRING, 
          description: "Estimated cooking time, e.g., '25 mins' or '২৫ মিনিট'." 
        },
        servings: { 
          type: Type.STRING, 
          description: "Suggested servings, e.g., '2-3 persons' or '২-৩ জন'." 
        },
        matchingIngredientsUsed: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "The provided ingredients from the user's available list that this recipe successfully uses. Use their specified names."
        },
        additionalIngredientsNeeded: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Essential household elements needed but not in the user's quick-select. Write this in the selected language."
        },
        instructions: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Chronological list of step-by-step preparation and cooking instructions in the selected language."
        },
        chefTips: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Authentic Indian kitchen secrets, garnish preferences, presentation hints, or best accompaniment options in the selected language."
        }
      },
      required: [
        "recipeName", 
        "prepTime", 
        "cookTime", 
        "servings", 
        "matchingIngredientsUsed", 
        "additionalIngredientsNeeded", 
        "instructions", 
        "chefTips"
      ]
    };

    const promptText = `Suggest an authentic, appealing, and delicious Indian recipe utilizing some or all of these available ingredients: ${ingredientsString}. Keep in mind typical Indian home cooking and provide a perfect, mouth-watering dish. Your response MUST strictly follow the exact JSON schema and be written beautifully in the specified language: ${lang}.`;

    const systemInstruction = lang === "Bengali"
      ? "আপনি একজন অত্যন্ত অভিজ্ঞ ও আন্তরিক বাঙালি প্রধান শেফ। আপনি খুব সহজ ও সুস্বাদু উপায়ে ঘরের সাধারণ উপাদান দিয়ে মজাদার ভারতীয় ও বাঙালি রান্না শেখাতে ভালোবাসেন। আপনার পুরো উত্তর (রান্নার নাম, প্রস্তুত প্রণালী, টিপস এবং প্রয়োজনীয় উপাদান) সুন্দর ও স্পষ্ট বাংলা হরফে হতে হবে।"
      : "You are a warm, highly experienced traditional Indian Head Chef. You love teaching others how to cook exquisite, flavor-packed Indian home-cooked meals easily with minimal ingredients. You always provide accurate cooking times, detailed practical steps, and insightful chef secrets/tips. Everything should be in English.";

    const aiResponse = await googleAI.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptText,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: recipeSchema,
        temperature: 0.8,
      }
    });

    const jsonText = aiResponse.text?.trim() || "{}";
    const recipeObject = JSON.parse(jsonText);

    // Save submission to Excel
    const uniqueId = `SUB-${Math.floor(100000 + Math.random() * 900000)}`;
    const timestampString = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
    
    appendRecordToExcel({
      id: uniqueId,
      timestamp: timestampString,
      ingredients: ingredientsString,
      recipeName: recipeObject.recipeName || "Special Indian Dish",
      prepTime: recipeObject.prepTime || "15 mins",
      cookTime: recipeObject.cookTime || "25 mins",
      chefTips: (recipeObject.chefTips || []).join(" | ") || "Enjoy your home-cooked meal!"
    });

    let s3Url: string | undefined;
    let s3Success = false;
    let s3ErrorMessage: string | undefined;

    // S3 integration
    if (s3Client && process.env.AWS_S3_BUCKET) {
      try {
        const s3Key = `cooking-history/report-${Date.now()}.xlsx`;
        s3Url = await uploadHistoryToS3(s3Key);
        s3Success = true;
      } catch (err: any) {
        console.error("S3 Upload Failed:", err);
        s3ErrorMessage = err.message || "Failed to push current ledger to S3.";
      }
    }

    // Determine history length
    let historyCount = 1;
    if (fs.existsSync(historyFilePath)) {
      try {
        const wb = XLSX.readFile(historyFilePath);
        const ws = wb.Sheets["History"];
        if (ws) {
          historyCount = XLSX.utils.sheet_to_json(ws).length;
        }
      } catch(e) {}
    }

    res.json({
      recipe: recipeObject,
      saved: true,
      s3Url: s3Url,
      s3Error: s3ErrorMessage,
      historyCount
    });

  } catch (error: any) {
    console.error("Recipe route error:", error);
    res.status(500).json({ error: error.message || "Something went wrong in the kitchens." });
  }
});


// ── VITE MIDDLEWARE INTERFACE INTEGRATION ──
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Helping Hand server running at http://localhost:${PORT}`);
  });
}

startServer();
