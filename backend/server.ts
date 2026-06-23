import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import * as XLSX_MODULE from "xlsx";
const XLSX = (XLSX_MODULE as any).default || XLSX_MODULE;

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
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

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

// ── GET S3 & KITCHEN STATUS ──
app.get("/api/status", (req, res) => {
  res.json({
    s3Active: false,
    s3Bucket: ""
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

// ── IN-MEMORY RECIPE CACHE AND OFFLINE CHEF ENGINE ──
const recipeCache = new Map<string, any>();

// Helper function to dynamically generate a delicious Indian recipe locally/offline
function generateLocalRecipe(ingredients: string[], lang: "English" | "Bengali") {
  const lowerIngs = ingredients.map(i => i.toLowerCase().trim());
  
  let recipeName = "";
  let prepTime = lang === "Bengali" ? "১৫ মিনিট" : "15 mins";
  let cookTime = lang === "Bengali" ? "২০ মিনিট" : "20 mins";
  let servings = lang === "Bengali" ? "২-৩ জন" : "2-3 servings";
  let matchingIngredientsUsed: string[] = [];
  let additionalIngredientsNeeded: string[] = [];
  let instructions: string[] = [];
  let chefTips: string[] = [];

  const has = (item: string) => lowerIngs.some(i => i.includes(item.toLowerCase()));

  // 1. PANEER
  if (has("paneer")) {
    matchingIngredientsUsed.push(ingredients.find(i => i.toLowerCase().includes("paneer")) || (lang === "Bengali" ? "পনির" : "Paneer"));
    if (has("tomato")) matchingIngredientsUsed.push(ingredients.find(i => i.toLowerCase().includes("tomato")) || "Tomato");
    if (has("onion")) matchingIngredientsUsed.push(ingredients.find(i => i.toLowerCase().includes("onion")) || "Onion");

    if (lang === "Bengali") {
      recipeName = "শাহী পনির মাখন মশালা (Shahi Paneer Butter Masala)";
      prepTime = "১৫ মিনিট";
      cookTime = "২৫ মিনিট";
      additionalIngredientsNeeded = ["মাখন/ঘি (Butter/Ghee)", "কাজুবাদাম বাটা", "কসুরি মেথি", "ফ্রেশ ক্রিম", "লবণ ও চিনি"];
      instructions = [
        "পনির কিউব আকারে কেটে হালকা গরম জলে ৫ মিনিট ভিজিয়ে রাখলে অতি নরম থাকবে।",
        "কড়াইতে মাখন ও তেল গরম করে পেঁয়াজ কুচি, আদা-রসুন বাটা ও টমেটো পেঁয়াজ ভালো করে কষিয়ে বাটা গ্রেভি তৈরি করুন।",
        "এবার গ্রেভিতে হলুদ, লঙ্কা গুঁড়ো এবং সামান্য গরম মশলা দিয়ে তেল আলাদা হওয়া পর্যন্ত মাঝারি আঁচে কষান।",
        "ধীরে ধীরে কাজুবাদাম বাটা ও হালকা গরম জল দিয়ে গ্রেভি ঘন হতে দিন।",
        "শেষে পনিরের কিউবগুলো দিয়ে ফোটান এবং কসুরি মেথি ও ক্রিম দিয়ে সুন্দর করে নামিয়ে নিন।"
      ];
      chefTips = [
        "পনির গ্রেভি দেওয়ার পর খুব বেশি ফোটাবেন না, এতে পনিরের নরম ভাব কমে শক্ত হয়ে যাওয়ার আশঙ্কা থাকে।",
        "জল ব্যবহারের পরিবর্তে সামান্য হালকা গরম দুধ দিলে গ্রেভির স্বাদ দুর্দান্ত রাজকীয় হয়।"
      ];
    } else {
      recipeName = "Shahi Paneer Butter Masala";
      prepTime = "15 mins";
      cookTime = "25 mins";
      additionalIngredientsNeeded = ["Butter / Ghee", "Cashew Paste", "Kasuri Methi", "Fresh Cream", "Salt & Sugar"];
      instructions = [
        "Cut paneer into neat cubes and soak in warm water for 5 minutes to keep them soft.",
        "Heat butter or oil in a pan, sauté chopped onions, ginger-garlic paste, and tomatoes until soft.",
        "Blend the tomato-onion mixture with cashew paste into a smooth gravy and pour back into the pan.",
        "Add turmeric, red chilli powder, garam masala, and salt. Cook until oil separates.",
        "Gently fold in the paneer cubes, add a splash of milk or cream, simmer for 5 minutes.",
        "Finish off with a culinary sprinkle of crushed Kasuri Methi and fresh cream before serving."
      ];
      chefTips = [
        "Avoid overcooking the Paneer as high heat for too long makes it rubbery.",
        "Using warm milk instead of water to thin the gravy gives a premium royal richness."
      ];
    }
  }
  // 2. CHICKEN
  else if (has("chicken")) {
    matchingIngredientsUsed.push(ingredients.find(i => i.toLowerCase().includes("chicken")) || (lang === "Bengali" ? "চিকেন" : "Chicken"));
    if (has("potato")) matchingIngredientsUsed.push(ingredients.find(i => i.toLowerCase().includes("potato")) || "Potato");
    if (has("onion")) matchingIngredientsUsed.push(ingredients.find(i => i.toLowerCase().includes("onion")) || "Onion");

    if (lang === "Bengali") {
      recipeName = "ঐতিহ্যবাহী কড়াই চিকেন কারি (Classic Chicken Curry)";
      prepTime = "২০ মিনিট";
      cookTime = "৩০ মিনিট";
      additionalIngredientsNeeded = ["সর্ষের তেল", "টক দই", "গরম মশলা গুঁড়ো", "রসুন-আদা বাটা", "লবণ ও কাশ্মীরি লঙ্কা"];
      instructions = [
        "চিকেন ধুয়ে টক দই, হলুদ, লঙ্কা গুঁড়ো এবং সর্ষের তেল দিয়ে ৩০ মিনিট ম্যারিনেট করে রাখুন।",
        "কড়াইতে সর্ষের তেল গরম করে আলু সোনালী করে ভেজে তুলে নিন। এবার পেঁয়াজ কুচি দিয়ে লালচে হওয়া পর্যন্ত ভাজুন।",
        "আদা-রসুন বাটা ও টমেটো পেস্ট দিয়ে মশলা কষিয়ে ম্যারিনেট করা মুরগির মাংস ও ভাজা আলু কষান।",
        "মাংস সেদ্ধ হয়ে গ্রেভি ঘন হয়ে এলে সামান্য গরম জল দিয়ে কম আঁচে ১০ মিনিট রান্না করুন এবং গরম মশলা ছড়িয়ে পরিবেশন করুন।"
      ];
      chefTips = [
        "মুরগির মাংস কষানোর সময় জল ব্যবহার না করে ঢাকা দিয়ে দিয়ে রান্না করলে মাংসের ভেতর মশলা ভালো ঢোকে ও নরম থাকে।",
        "গ্রেভি তৈরি করতে সবসময় হালকা গরম জল ব্যবহার করুন, এতে রান্নার নিখুঁত টেক্সচার বজায় থাকে।"
      ];
    } else {
      recipeName = "Traditional Homestyle Chicken Curry";
      prepTime = "20 mins";
      cookTime = "30 mins";
      additionalIngredientsNeeded = ["Mustard Oil", "Yogurt", "Ginger-Garlic Paste", "Garam Masala", "Kashmiri Red Chilli"];
      instructions = [
        "Marinate the chicken with yogurt, turmeric, red chilli powder, and a dash of mustard oil for 30 minutes.",
        "Heat mustard oil in a solid-bottom kadai. Fry peeled potato halves till golden and set aside.",
        "In the same oil, add bay leaf, whole cumin seeds, and sauté onions until deeply caramelized.",
        "Add ginger-garlic paste and tomatoes. Sauté until oil begins to separate from the spice base.",
        "Add marinated chicken and potatoes, stir well, cover, and let it cook in its own juices on medium heat.",
        "Pour in a cup of hot water, simmer for 15 minutes, and finish with fresh coriander and a pinch of garam masala."
      ];
      chefTips = [
        "Caramelizing the onions slowly is the real secret of that gorgeous dark golden gravy color.",
        "Adding hot water instead of cold water prevents the cooking process from stalling, keeping chicken tender."
      ];
    }
  }
  // 3. FISH
  else if (has("fish")) {
    matchingIngredientsUsed.push(ingredients.find(i => i.toLowerCase().includes("fish")) || (lang === "Bengali" ? "মাছ" : "Fish"));
    if (has("potato")) matchingIngredientsUsed.push("Potato");
    if (has("mustard oil")) matchingIngredientsUsed.push("Mustard Oil");

    if (lang === "Bengali") {
      recipeName = "বাঙালি স্টাইল রুই মাছের পাতলা ঝোল (Traditional Fish Curry)";
      prepTime = "১৫ মিনিট";
      cookTime = "১৫ মিনিট";
      additionalIngredientsNeeded = ["কালো জিরে", "হলুদ গুঁড়ো", "জিরে গুঁড়ো", "সর্ষের তেল", "সবুজ লঙ্কা", "লবণ"];
      instructions = [
        "মাছের টুকরোগুলো নুন ও হলুদ মাখিয়ে ১০ মিনিট রেখে দিন।",
        "কড়াইতে সর্ষের তেল ধোঁয়া ওঠা পর্যন্ত গরম করে মাছের টুকরোগুলো দু'পিঠ লালচে করে ভেজে তুলে রাখুন।",
        "ওই তেলেই লম্বা করে কাটা আলু ভেজে নিয়ে কালো জিরে ও কাঁচা লঙ্কা ফোড়ন দিন।",
        "হলুদ, জিরে ও লঙ্কা গুঁড়ো সামান্য জলে গুলে কড়াইতে ঢেলে দিন এবং ভালো করে কষান।",
        "ঝোল সুগন্ধ ছড়ালে গরম জল দিন। ঝোল ফুটলে মাছের টুকরোগুলো দিয়ে ৫ মিনিট ফুটিয়ে নামিয়ে নিন।"
      ];
      chefTips = [
        "মাছ ভাজার সময় তেল অবশ্যই খুব ভালো করে গরম হতে হবে, তা না হলে মাছ কড়াইতে লেগে ভেঙে যেতে পারে।",
        "নামানোর আগে কাঁচা সর্ষের তেল উপর থেকে ছড়িয়ে দিলে স্বাদ অনেক বেড়ে যায়।"
      ];
    } else {
      recipeName = "Bengali Style Fish Curry (Maacher Jhol)";
      prepTime = "15 mins";
      cookTime = "15 mins";
      additionalIngredientsNeeded = ["Mustard Oil", "Kalonji (Black Cumin)", "Turmeric", "Cumin Powder", "Green Chillies", "Salt"];
      instructions = [
        "Rub fish steaks with turmeric and salt. Let it rest for 10 minutes to absorb.",
        "Heat mustard oil in a skillet until smoking hot. Fry fish steaks until crispy golden on both sides. Set aside.",
        "In the remaining oil, pan-fry potato wedges and set aside. Temper the oil with Kalonji and slit green chillies.",
        "Mix turmeric, cumin powder, and red chilli powder in 3 tbsp water. Pour into the pan and sauté until aromatic.",
        "Add fried potatoes and 1.5 cups of hot water. Let it boil, cover, and cook until potatoes are tender.",
        "Slide the fried fish back into the simmering gravy, boil for 5 minutes, and garnish with fresh cilantro."
      ];
      chefTips = [
        "Ensure the mustard oil is hot enough (raising white smoke) so the fish doesn't stick or disintegrate.",
        "Drizzling a teaspoon of raw mustard oil right before switching off the gas adds a beautiful punchy aroma."
      ];
    }
  }
  // 4. EGGS
  else if (has("eggs") || has("egg")) {
    matchingIngredientsUsed.push(ingredients.find(i => i.toLowerCase().includes("egg")) || (lang === "Bengali" ? "ডিম" : "Eggs"));
    if (has("potato")) matchingIngredientsUsed.push("Potato");
    if (has("tomato")) matchingIngredientsUsed.push("Tomato");

    if (lang === "Bengali") {
      recipeName = "ধাবা স্টাইল ডিম মশলা কষা (Spicy Egg Curry)";
      prepTime = "১০ মিনিট";
      cookTime = "১৫ মিনিট";
      additionalIngredientsNeeded = ["রসুন কুচি", "পেঁয়াজ বাটা", "আদা পেস্ট", "গরম মশলা", "তেল ও লবণ"];
      instructions = [
        "ডিম সেদ্ধ করে খোসা ছাড়িয়ে ছুরি দিয়ে হালকা চিরে নিয়ে সামান্য হলুদ দিয়ে হালকা ভেজে নিন।",
        "কড়াইতে তেল গরম করে পেঁয়াজ কুচি লালচে করে ভেজে আদা-রসুন বাটা ও টমেটো পেস্ট কষান।",
        "হলুদ, ধনে ও লঙ্কা গুঁড়ো ছড়িয়ে ভালো করে মশলা কষিয়ে সেদ্ধ আলু ও ডিম যোগ করুন।",
        "মশলার সাথে ডিম ৫ মিনিট কষিয়ে সামান্য উষ্ণ জল দিয়ে মাঝারি আঁচে ১০ মিনিট রান্না করুন।"
      ];
      chefTips = [
        "ডিম ভাজার আগে হালকা চিরে দিলে তেল ফোটে না এবং মশলা অনেক সহজে ডিমের ভেতরে ঢোকে।",
        "এক চামচ ঘি শেষে ছড়ালে ডিমের তরকারি চমৎকার সুস্বাদু হয়।"
      ];
    } else {
      recipeName = "Dhaba Style Spicy Egg Curry";
      prepTime = "10 mins";
      cookTime = "15 mins";
      additionalIngredientsNeeded = ["Boiled Eggs", "Bay Leaf", "Onion-Ginger-Garlic Paste", "Garam Masala", "Ghee/Oil", "Salt"];
      instructions = [
        "Boil eggs, peel them, and make small slits with a knife. Fry in hot oil with a pinch of turmeric.",
        "In the same pan, heat oil, temper with cumin and bay leaf, then add finely chopped onions.",
        "Sauté onion until translucent, add ginger-garlic paste and tomatoes. Fry until smooth.",
        "Add turmeric, coriander powder, red chilli powder, and salt. Sauté the spices wonderfully.",
        "Add the fried eggs and potatoes, toss for 2 minutes to coat with spices. Pour 1 cup of hot water and simmer.",
        "Stir in garam masala and freshly chopped coriander leaves. Serve hot with steamed rice."
      ];
      chefTips = [
        "Slitting the eggs prevents them from bursting in hot oil and lets the warm gravy penetrate deep inside.",
        "Finishing with a teaspoon of pure ghee enhances the rustic Dhaba flavors instantly."
      ];
    }
  }
  // 5. CAULIFLOWER / ALOO GOBI
  else if (has("cauliflower") || (has("potato") && has("tomato"))) {
    if (has("cauliflower")) matchingIngredientsUsed.push("Cauliflower");
    if (has("potato")) matchingIngredientsUsed.push("Potato");
    if (has("tomato")) matchingIngredientsUsed.push("Tomato");

    if (lang === "Bengali") {
      recipeName = "শাহি আলু ফুলকপির ডালনা (Aloo Gobi Shahi)";
      prepTime = "১০ মিনিট";
      cookTime = "১৫ মিনিট";
      additionalIngredientsNeeded = ["জিরা ফোড়ন", "আদা বাটা", "জিরা গুঁড়ো", "গরম মশলা", "সর্ষের তেল", "লবণ ও সামান্য চিনি"];
      instructions = [
        "ফুলকপি কেটে ভাপিয়ে জল ঝরিয়ে নিন এবং কড়াইতে সোনালী করে ভেজে তুলে রাখুন।",
        "কড়াইতে আদা কুচি ও টমেটো দিয়ে সামান্য হলুদ ও জিরা গুঁড়ো কষিয়ে আলু ও কোপি যোগ করুন।",
        "স্বাদমতো নুন ও এক চিমটি চিনি দিয়ে সবজিগুলো মশলার সাথে ভালো করে নাড়ুন।",
        "১ কাপ গরম জল দিয়ে মাঝারি আঁচে ঢাকা দিয়ে সবজি সেদ্ধ হতে দিন। শেষে ঘি ও গরম মশলা ছড়িয়ে নামান।"
      ];
      chefTips = [
        "ফুলকপি রান্নার আগে ভাপিয়ে নিলে গ্যাস হওয়ার ভয় কম থাকে এবং এর সুগন্ধ অনেক বেশি আকর্ষণীয় হয়।",
        "অল্প চিনি দিলে সবজির নোনতা-ঝাল স্বাদের চমৎকার ভারসাম্য তৈরি হয়।"
      ];
    } else {
      recipeName = "Shahi Aloo Gobi Masala";
      prepTime = "10 mins";
      cookTime = "15 mins";
      additionalIngredientsNeeded = ["Cumin Seeds", "Ginger Paste", "Cumin Powder", "Garam Masala", "Mustard Oil / Ghee", "Salt & Sugar"];
      instructions = [
        "Dismantle cauliflower into medium florets, blanch in boiling water with salt for 3 minutes, and drain.",
        "Heat oil in a pan, fry potato cubes and cauliflower florets separately until lightly golden. Set aside.",
        "Sauté cumin seeds, bay leaf, and ginger paste in the pan. Add chopped tomatoes and cook until soft.",
        "Stir in turmeric, cumin powder, red chilli powder, and salt. Sauté the spices wonderfully.",
        "Add the partially fried potato and cauliflower. Toss carefully so as not to break the tender florets.",
        "Add 1/2 cup of hot water, cover, and let it simmer on low heat for 10 minutes. Garnish with garam masala."
      ];
      chefTips = [
        "Blanching the cauliflower florets in lightly salted water reduces cooking time and clears strong plant smells.",
        "Adding a small pinch of sugar brightens up the aromatic flavors without making it overly sweet."
      ];
    }
  }
  // 6. DAL / CHICKPEAS
  else if (has("dal") || has("chole") || has("rajma")) {
    if (has("dal")) matchingIngredientsUsed.push("Dal");
    if (has("chole")) matchingIngredientsUsed.push("Chole");
    if (has("rajma")) matchingIngredientsUsed.push("Rajma");

    if (lang === "Bengali") {
      recipeName = "ধাবা স্টাইল ডাল ফ্রাই (Tadka Dal)";
      prepTime = "১৫ মিনিট";
      cookTime = "২০ মিনিট";
      additionalIngredientsNeeded = ["হলুদ", "রসুন কুচি", "সবুজ লঙ্কা", "জিরা ও হিং", "ঘি বা মাখন"];
      instructions = [
        "ডাল ভালো করে ধুয়ে সামান্য নুন ও হলুদ দিয়ে সেদ্ধ করে রাখুন।",
        "কড়াইতে ঘি বা তেল গরম করে শুকনো লঙ্কা, রসুন কুচি ও পেঁয়াজ সামান্য লাল করে ভাজুন।",
        "টমেটো পেস্ট করে মশলায় কষিয়ে গরম ডাল কড়াইতে ঢেলে দিন ও সুস্বাদু করে ফোটান।",
        "অন্য ছোট হাতায় ঘি গরম করে জিরে ও হিং দিয়ে ডালের উপর শেষ ফোড়ন (Tadka) ঢেলে দিন।"
      ];
      chefTips = [
        "ডাল ফুটে নামানোর ঠিক আগে সামান্য কসুরি মেথি হাতের তালুতে ঘষে ছড়িয়ে দিলে খাঁটি পাঞ্জাবি ধাবার স্বাদ মেলে।",
        "দ্বিগুণ ফোড়নের সময় হিং ব্যবহার করার চেষ্টা করবেন, এতে ডাল সহজে হজম হয় ও দুর্দান্ত গন্ধ ছড়ায়।"
      ];
    } else {
      recipeName = "Dhaba Style Double Tadka Dal";
      prepTime = "15 mins";
      cookTime = "20 mins";
      additionalIngredientsNeeded = ["Turmeric & Salt", "Minced Garlic", "Whole Red Chillies", "Cumin & Hing", "Butter or Ghee"];
      instructions = [
        "Wash and pressure cook the lentils (dal) with a pinch of turmeric and salt until mushy.",
        "In a saucepan, heat ghee or butter. Sauté whole cumin, bay leaf, dry red chillies, and minced garlic.",
        "Add chopped onions and green chillies, fry till golden-brown, then stir in chopped tomatoes.",
        "Add cumin powder, red chilli powder, and cook until tomatoes turn soft. Pour in the boiled dal and stir.",
        "In a separate small ladle, heat aromatic ghee, splutter cumin and hing (asafoetida), and pour over the hot boiling dal. Serve immediately."
      ];
      chefTips = [
        "The double tadka (double tempering) technique gives the dal an incredibly rich and smokey commercial grade touch.",
        "Using a generous pinch of asafoetida (hing) in the second tempering aids wholesome digestion and opens up smell profile."
      ];
    }
  }
  // 7. DEFAULT MIX VEG / RICE / JEERA ALOO
  else {
    matchingIngredientsUsed = ingredients.slice(0, 3);
    if (matchingIngredientsUsed.length === 0) {
      matchingIngredientsUsed = lang === "Bengali" ? ["আলু"] : ["Potato"];
    }

    if (lang === "Bengali") {
      recipeName = "ঐতিহ্যবাহী আলু-জিরে বাহারি তরকারি (Aromatic Jeera Aloo)";
      prepTime = "১০ মিনিট";
      cookTime = "১২ মিনিট";
      additionalIngredientsNeeded = ["গোটা জিরে", "হলুদ গুঁড়ো", "লঙ্কা গুঁড়ো", "তেল ও লবণ"];
      instructions = [
        "আলুগুলো ডুমো করে কেটে সেদ্ধ বা সোনালী করে ভেজে নিন।",
        "একটি কড়াইতে সর্ষের তেল গরম করে একটু বেশি পরিমাণ গোটা জিরে ফোড়ন দিন।",
        "জিরে ফুটলে আদা কুচি ও কাঁচা লঙ্কা চেরা দিয়ে আলুগুলো ছেড়ে কষান।",
        "লবণ, হলুদ গুঁড়ো ও লঙ্কা গুঁড়ো ছড়িয়ে মাঝারি আঁচে ৫ মিনিট রান্না করে ধনেপাতা ছড়িয়ে নামান।"
      ];
      chefTips = [
        "জিরে আলু বানানোর সময় গোটা জিরে যাতে পুড়ে কালো না হয়ে যায় সেদিকে খেয়াল রাখবেন, হালকা সোনালী জিরের সুবাস অসাধারণ।"
      ];
    } else {
      recipeName = "Aromatic Homestyle Jeera Aloo";
      prepTime = "10 mins";
      cookTime = "12 mins";
      additionalIngredientsNeeded = ["Whole Cumin Seeds", "Turmeric Powder", "Amchur / Lemon juice", "Oil / Ghee", "Salt & Chilli"];
      instructions = [
        "Boil potatoes, peel them, and dice into medium cubes.",
        "Heat ghee or cooking oil in a pan. Add a generous amount of whole cumin seeds and let them splutter.",
        "Toss in ginger juliennes and slit green chillies, sauté for 30 seconds.",
        "Add the potato cubes along with turmeric, red chilli powder, dry mango powder (amchur), and salt.",
        "Stir gently on high flame for 5 minutes until crispy golden-brown edges form.",
        "Garnish with lots of fresh coriander leaves and serve warm with hot rotis."
      ];
      chefTips = [
        "Be careful not to burn the cumin seeds, as charred cumin leaves a bitter aftertaste in the dish.",
        "Using pre-boiled, thoroughly cooled potatoes helps them hold their shape and develop crispier edges."
      ];
    }
  }

  return {
    recipeName,
    prepTime,
    cookTime,
    servings,
    matchingIngredientsUsed,
    additionalIngredientsNeeded,
    instructions,
    chefTips
  };
}

// ── AI ASSISTANT & RECIPE RESPONSE ──
app.post("/api/recipe", async (req, res) => {
  const { ingredients, language } = req.body;
  const lang = language === "Bengali" ? "Bengali" : "English";
  
  if (!ingredients || !Array.isArray(ingredients) || ingredients.length === 0) {
    return res.status(400).json({ error: "Please select at least one ingredient to seek culinary guidance." });
  }

  // 1. QUERY MEMOIZATION CACHE (Senior architecture pattern to protect API Key load)
  const sortedIngredients = [...ingredients].map(x => x.trim().toLowerCase()).sort();
  const cacheKey = `${sortedIngredients.join(",")}:${lang}`;
  
  if (recipeCache.has(cacheKey)) {
    console.log(`[Cache Hit] Serving memoized recipe from local server context for: ${cacheKey}`);
    const cachedRecipe = recipeCache.get(cacheKey);
    
    // Save to compilation history record ledger
    const uniqueId = `SUB-C-${Math.floor(100000 + Math.random() * 900000)}`;
    const timestampString = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
    appendRecordToExcel({
      id: uniqueId,
      timestamp: timestampString,
      ingredients: ingredients.join(", "),
      recipeName: cachedRecipe.recipeName || "Special Indian Dish",
      prepTime: cachedRecipe.prepTime || "15 mins",
      cookTime: cachedRecipe.cookTime || "25 mins",
      chefTips: (cachedRecipe.chefTips || []).join(" | ") || "Enjoy your meal!"
    });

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

    return res.json({
      recipe: cachedRecipe,
      saved: true,
      historyCount,
      cached: true,
      isLocalLlm: !!cachedRecipe.isLocalLlm,
      isFallback: !!cachedRecipe.isFallback
    });
  }

  const hasApiKey = !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== "";
  const localLlmUrl = process.env.LOCAL_LLM_URL && process.env.LOCAL_LLM_URL.trim() !== "" ? process.env.LOCAL_LLM_URL.trim() : null;
  let recipeObject;
  let isFallback = false;
  let isLocalLlm = false;

  // 2. RUN LOCAL LLM, LIVELY GEMINI, OR NATIVE CHEF DEGRADED MODE
  if (localLlmUrl) {
    try {
      const targetModel = process.env.LOCAL_LLM_MODEL || "gemma2";
      console.log(`[Local LLM] Contacting local endpoint: ${localLlmUrl}/chat/completions with model: ${targetModel}`);
      
      const promptText = `Suggest an authentic, appealing, and delicious Indian recipe utilizing some or all of these available ingredients: ${ingredients.join(", ")}. Keep in mind typical Indian home cooking and provide a perfect, mouth-watering dish. Your response MUST be valid JSON matching this exact schema:
{
  "recipeName": "Title of the cooking recipe in ${lang}",
  "prepTime": "Estimated preparation time, e.g. '15 mins' or '১৫ মিনিট'",
  "cookTime": "Estimated cooking time, e.g. '25 mins' or '২৫ মিনিট'",
  "servings": "Suggested servings count",
  "matchingIngredientsUsed": ["ingredientA", "ingredientB"],
  "additionalIngredientsNeeded": ["requiredA", "requiredB"],
  "instructions": ["Step 1 description", "Step 2 description"],
  "chefTips": ["Pro tip 1", "Pro tip 2"]
}
Output only raw, clean JSON starting with '{' and ending with '}'. Do not include markdown codeblocks, notes, or chat chatter outside the JSON object. Keep it strictly in language: ${lang}.`;

      const response = await fetch(`${localLlmUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: targetModel,
          messages: [
            {
              role: "system",
              content: lang === "Bengali"
                ? "আপনি একজন অত্যন্ত অভিজ্ঞ ও আন্তরিক বাঙালি প্রধান শেফ। আপনি খুব সহজ ও সুস্বাদু উপায়ে ঘরের সাধারণ উপাদান দিয়ে মজাদার ভারতীয় ও বাঙালি রান্না শেখাতে ভালোবাসেন। আপনার পুরো উত্তর সুন্দর ও স্পষ্ট বাংলায় এবং নিষ্কলুষ JSON হরফে হতে হবে।"
                : "You are a warm, highly experienced traditional Indian Head Chef. You love teaching others how to cook exquisite, flavor-packed Indian home-cooked meals easily with minimal ingredients. You always respond with clean valid JSON text only conforming to the requested schema."
            },
            {
              role: "user",
              content: promptText
            }
          ],
          temperature: 0.7,
          response_format: { type: "json_object" }
        })
      });

      if (!response.ok) {
        throw new Error(`Local LLM server responded with HTTP status: ${response.status}`);
      }

      const llmResult = await response.json();
      const contentText = llmResult.choices[0].message.content.trim();
      
      let cleanedJson = contentText;
      if (cleanedJson.startsWith("```")) {
        cleanedJson = cleanedJson.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
      }
      
      recipeObject = JSON.parse(cleanedJson);
      recipeObject.isLocalLlm = true;
      isLocalLlm = true;
      console.log(`[Local LLM] Structured recipe successfully received: ${recipeObject.recipeName}`);
      
      // Store in memory cache to avoid unnecessary calls for identical sets
      recipeCache.set(cacheKey, recipeObject);
    } catch (llmError: any) {
      console.warn("Local LLM call failed. Falling back to rule-based local Chef engine:", llmError);
      recipeObject = generateLocalRecipe(ingredients, lang);
      isFallback = true;
    }
  } else if (hasApiKey) {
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
        ? "আপনি একজন অত্যন্ত অভিজ্ঞ ও আন্তরিক বাঙালি প্রধান শেফ। আপনি খুব সহজ ও সুস্বাদু উপায়ে ঘরের সাধারণ উপাদান দিয়ে মজাদার ভারতীয় ও বাঙালি রান্না শেখাতে ভালোবাসেন। আপনার পুরো উত্তর (রান্নার নাম, প্রস্তুত প্রণালী, টিপস এবং প্রয়োজনীয় উপাদান) সুন্দর ও স্পষ্ট বাংলা হরফে হতে হবে।"
        : "You are a warm, highly experienced traditional Indian Head Chef. You love teaching others how to cook exquisite, flavor-packed Indian home-cooked meals easily with minimal ingredients. You always provide accurate cooking times, detailed practical steps, and insightful chef secrets/tips. Everything should be in English.";

      console.log(`[Gemini API] Requesting live generation for ingredients: [${ingredientsString}]`);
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
      recipeObject = JSON.parse(jsonText);
      
      // Store in memory cache to avoid loading on the key for future identical queries
      recipeCache.set(cacheKey, recipeObject);
    } catch (apiError: any) {
      console.warn("Gemini API call failed or timed out. Falling back to robust local Chef engine:", apiError);
      recipeObject = generateLocalRecipe(ingredients, lang);
      isFallback = true;
    }
  } else {
    console.log("No GEMINI_API_KEY environment variable provided. Falling back seamlessly to local Chef engine.");
    recipeObject = generateLocalRecipe(ingredients, lang);
    isFallback = true;
  }

  try {
    const uniqueId = `SUB-${Math.floor(100000 + Math.random() * 900000)}`;
    const timestampString = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
    const ingredientsString = ingredients.join(", ");

    appendRecordToExcel({
      id: uniqueId,
      timestamp: timestampString,
      ingredients: ingredientsString,
      recipeName: recipeObject.recipeName || "Special Indian Dish",
      prepTime: recipeObject.prepTime || "15 mins",
      cookTime: recipeObject.cookTime || "25 mins",
      chefTips: (recipeObject.chefTips || []).join(" | ") || "Enjoy your meal!"
    });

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
      historyCount,
      isFallback,
      isLocalLlm
    });
  } catch (error: any) {
    console.error("Recipe route record keeping error:", error);
    res.status(500).json({ error: error.message || "Failed to record recipe submission inside workbook." });
  }
});


// ── VITE MIDDLEWARE INTERFACE INTEGRATION ──
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const frontendRoot = path.resolve(process.cwd(), "..", "frontend");
    const vite = await createViteServer({
      root: frontendRoot,
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), "..", "frontend", "dist");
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
