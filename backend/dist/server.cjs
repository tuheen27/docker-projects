var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_url = require("url");
var import_vite = require("vite");
var import_genai = require("@google/genai");
var XLSX_MODULE = __toESM(require("xlsx"), 1);

// local-llm.ts
function buildSystemInstruction(lang) {
  return lang === "Bengali" ? "\u0986\u09AA\u09A8\u09BF \u098F\u0995\u099C\u09A8 \u0985\u09A4\u09CD\u09AF\u09A8\u09CD\u09A4 \u0985\u09AD\u09BF\u099C\u09CD\u099E \u0993 \u0986\u09A8\u09CD\u09A4\u09B0\u09BF\u0995 \u09AC\u09BE\u0999\u09BE\u09B2\u09BF \u09AA\u09CD\u09B0\u09A7\u09BE\u09A8 \u09B6\u09C7\u09AB\u0964 \u0986\u09AA\u09A8\u09BF \u0996\u09C1\u09AC \u09B8\u09B9\u099C \u0993 \u09B8\u09C1\u09B8\u09CD\u09AC\u09BE\u09A6\u09C1 \u0989\u09AA\u09BE\u09AF\u09BC\u09C7 \u0998\u09B0\u09C7\u09B0 \u09B8\u09BE\u09A7\u09BE\u09B0\u09A3 \u0989\u09AA\u09BE\u09A6\u09BE\u09A8 \u09A6\u09BF\u09DF\u09C7 \u09AE\u099C\u09BE\u09A6\u09BE\u09B0 \u09AD\u09BE\u09B0\u09A4\u09C0\u09DF \u0993 \u09AC\u09BE\u0999\u09BE\u09B2\u09BF \u09B0\u09BE\u09A8\u09CD\u09A8\u09BE \u09B6\u09C7\u0996\u09BE\u09A4\u09C7 \u09AD\u09BE\u09B2\u09CB\u09AC\u09BE\u09B8\u09C7\u09A8\u0964 \u0986\u09AA\u09A8\u09BE\u09B0 \u09AA\u09C1\u09B0\u09CB \u0989\u09A4\u09CD\u09A4\u09B0 \u09B8\u09C1\u09A8\u09CD\u09A6\u09B0 \u0993 \u09B8\u09CD\u09AA\u09B7\u09CD\u099F \u09AC\u09BE\u0982\u09B2\u09BE\u09DF \u098F\u09AC\u0982 \u09A8\u09BF\u09B7\u09CD\u0995\u09B2\u09C1\u09B7 JSON \u09B9\u09B0\u09AB\u09C7 \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964" : "You are a warm, highly experienced traditional Indian Head Chef. You love teaching others how to cook exquisite, flavor-packed Indian home-cooked meals easily with minimal ingredients. You always respond with clean valid JSON text only conforming to the requested schema.";
}
function buildPrompt(ingredients, lang) {
  return `Suggest an authentic, appealing, and delicious Indian recipe utilizing some or all of these available ingredients: ${ingredients.join(", ")}. Keep in mind typical Indian home cooking and provide a perfect, mouth-watering dish. Your response MUST be valid JSON matching this exact schema:
{
  "recipeName": "Title of the cooking recipe in ${lang}",
  "prepTime": "Estimated preparation time, e.g. '15 mins' or '\u09E7\u09EB \u09AE\u09BF\u09A8\u09BF\u099F'",
  "cookTime": "Estimated cooking time, e.g. '25 mins' or '\u09E8\u09EB \u09AE\u09BF\u09A8\u09BF\u099F'",
  "servings": "Suggested servings count",
  "matchingIngredientsUsed": ["ingredientA", "ingredientB"],
  "additionalIngredientsNeeded": ["requiredA", "requiredB"],
  "instructions": ["Step 1 description", "Step 2 description"],
  "chefTips": ["Pro tip 1", "Pro tip 2"]
}
Output only raw, clean JSON starting with '{' and ending with '}'. Do not include markdown codeblocks, notes, or chat chatter outside the JSON object. Keep it strictly in language: ${lang}.`;
}
function cleanJsonContent(content) {
  let cleanedJson = content.trim();
  if (cleanedJson.startsWith("```")) {
    cleanedJson = cleanedJson.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
  }
  return cleanedJson;
}
async function generateRecipeWithLocalLlm(params) {
  const { ingredients, lang, localLlmUrl, localLlmModel } = params;
  const response = await fetch(`${localLlmUrl}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: localLlmModel,
      messages: [
        {
          role: "system",
          content: buildSystemInstruction(lang)
        },
        {
          role: "user",
          content: buildPrompt(ingredients, lang)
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
  const contentText = llmResult?.choices?.[0]?.message?.content;
  if (!contentText || typeof contentText !== "string") {
    throw new Error("Local LLM response did not include JSON content.");
  }
  const recipeObject = JSON.parse(cleanJsonContent(contentText));
  recipeObject.isLocalLlm = true;
  return recipeObject;
}

// server.ts
var import_meta = {};
var XLSX = XLSX_MODULE.default || XLSX_MODULE;
var resolvedFilename = "";
var resolvedDirname = "";
try {
  resolvedFilename = (0, import_url.fileURLToPath)(import_meta.url);
  resolvedDirname = import_path.default.dirname(resolvedFilename);
} catch (e) {
  resolvedFilename = __filename;
  resolvedDirname = __dirname;
}
var app = (0, import_express.default)();
var PORT = Number(process.env.PORT) || 8080;
app.use(import_express.default.json());
var historyFilePath = import_path.default.join(process.cwd(), "cooking_history.xlsx");
function appendRecordToExcel(record) {
  let wb;
  let ws;
  let rows = [];
  if (import_fs.default.existsSync(historyFilePath)) {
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
  rows.push({
    "Submission ID": record.id,
    "Date & Time": record.timestamp,
    "Selected Ingredients": record.ingredients,
    "Suggested Recipe": record.recipeName,
    "Prep Time": record.prepTime,
    "Cook Time": record.cookTime,
    "Chef Secret / Tips": record.chefTips
  });
  const newWs = XLSX.utils.json_to_sheet(rows);
  newWs["!cols"] = [
    { wch: 15 },
    // ID
    { wch: 25 },
    // Timestamp
    { wch: 40 },
    // Ingredients
    { wch: 30 },
    // Recipe
    { wch: 12 },
    // Prep
    { wch: 12 },
    // Cook
    { wch: 50 }
    // Tips
  ];
  if (wb.SheetNames.includes("History")) {
    wb.Sheets["History"] = newWs;
  } else {
    XLSX.utils.book_append_sheet(wb, newWs, "History");
  }
  XLSX.writeFile(wb, historyFilePath);
}
app.get("/api/status", (req, res) => {
  res.json({
    s3Active: false,
    s3Bucket: ""
  });
});
app.get("/api/history", (req, res) => {
  if (!import_fs.default.existsSync(historyFilePath)) {
    return res.json({ history: [] });
  }
  try {
    const wb = XLSX.readFile(historyFilePath);
    const ws = wb.Sheets["History"];
    if (!ws) {
      return res.json({ history: [] });
    }
    const rows = XLSX.utils.sheet_to_json(ws);
    const history = rows.map((r) => ({
      id: r["Submission ID"] || "N/A",
      timestamp: r["Date & Time"] || "N/A",
      ingredients: r["Selected Ingredients"] ? r["Selected Ingredients"].split(", ") : [],
      recipeName: r["Suggested Recipe"] || "N/A",
      prepTime: r["Prep Time"] || "0 mins",
      cookTime: r["Cook Time"] || "0 mins",
      chefTip: r["Chef Secret / Tips"] || "Enjoy your meal!"
    }));
    res.json({ history });
  } catch (error) {
    console.error("Error reading history from Excel:", error);
    res.status(500).json({ error: "Failed to read history data." });
  }
});
app.get("/api/history/download", (req, res) => {
  if (!import_fs.default.existsSync(historyFilePath)) {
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
  const fileStream = import_fs.default.createReadStream(historyFilePath);
  fileStream.pipe(res);
});
var recipeCache = /* @__PURE__ */ new Map();
function generateLocalRecipe(ingredients, lang) {
  const lowerIngs = ingredients.map((i) => i.toLowerCase().trim());
  let recipeName = "";
  let prepTime = lang === "Bengali" ? "\u09E7\u09EB \u09AE\u09BF\u09A8\u09BF\u099F" : "15 mins";
  let cookTime = lang === "Bengali" ? "\u09E8\u09E6 \u09AE\u09BF\u09A8\u09BF\u099F" : "20 mins";
  let servings = lang === "Bengali" ? "\u09E8-\u09E9 \u099C\u09A8" : "2-3 servings";
  let matchingIngredientsUsed = [];
  let additionalIngredientsNeeded = [];
  let instructions = [];
  let chefTips = [];
  const has = (item) => lowerIngs.some((i) => i.includes(item.toLowerCase()));
  if (has("paneer")) {
    matchingIngredientsUsed.push(ingredients.find((i) => i.toLowerCase().includes("paneer")) || (lang === "Bengali" ? "\u09AA\u09A8\u09BF\u09B0" : "Paneer"));
    if (has("tomato")) matchingIngredientsUsed.push(ingredients.find((i) => i.toLowerCase().includes("tomato")) || "Tomato");
    if (has("onion")) matchingIngredientsUsed.push(ingredients.find((i) => i.toLowerCase().includes("onion")) || "Onion");
    if (lang === "Bengali") {
      recipeName = "\u09B6\u09BE\u09B9\u09C0 \u09AA\u09A8\u09BF\u09B0 \u09AE\u09BE\u0996\u09A8 \u09AE\u09B6\u09BE\u09B2\u09BE (Shahi Paneer Butter Masala)";
      prepTime = "\u09E7\u09EB \u09AE\u09BF\u09A8\u09BF\u099F";
      cookTime = "\u09E8\u09EB \u09AE\u09BF\u09A8\u09BF\u099F";
      additionalIngredientsNeeded = ["\u09AE\u09BE\u0996\u09A8/\u0998\u09BF (Butter/Ghee)", "\u0995\u09BE\u099C\u09C1\u09AC\u09BE\u09A6\u09BE\u09AE \u09AC\u09BE\u099F\u09BE", "\u0995\u09B8\u09C1\u09B0\u09BF \u09AE\u09C7\u09A5\u09BF", "\u09AB\u09CD\u09B0\u09C7\u09B6 \u0995\u09CD\u09B0\u09BF\u09AE", "\u09B2\u09AC\u09A3 \u0993 \u099A\u09BF\u09A8\u09BF"];
      instructions = [
        "\u09AA\u09A8\u09BF\u09B0 \u0995\u09BF\u0989\u09AC \u0986\u0995\u09BE\u09B0\u09C7 \u0995\u09C7\u099F\u09C7 \u09B9\u09BE\u09B2\u0995\u09BE \u0997\u09B0\u09AE \u099C\u09B2\u09C7 \u09EB \u09AE\u09BF\u09A8\u09BF\u099F \u09AD\u09BF\u099C\u09BF\u09AF\u09BC\u09C7 \u09B0\u09BE\u0996\u09B2\u09C7 \u0985\u09A4\u09BF \u09A8\u09B0\u09AE \u09A5\u09BE\u0995\u09AC\u09C7\u0964",
        "\u0995\u09DC\u09BE\u0987\u09A4\u09C7 \u09AE\u09BE\u0996\u09A8 \u0993 \u09A4\u09C7\u09B2 \u0997\u09B0\u09AE \u0995\u09B0\u09C7 \u09AA\u09C7\u0981\u09DF\u09BE\u099C \u0995\u09C1\u099A\u09BF, \u0986\u09A6\u09BE-\u09B0\u09B8\u09C1\u09A8 \u09AC\u09BE\u099F\u09BE \u0993 \u099F\u09AE\u09C7\u099F\u09CB \u09AA\u09C7\u0981\u09DF\u09BE\u099C \u09AD\u09BE\u09B2\u09CB \u0995\u09B0\u09C7 \u0995\u09B7\u09BF\u09DF\u09C7 \u09AC\u09BE\u099F\u09BE \u0997\u09CD\u09B0\u09C7\u09AD\u09BF \u09A4\u09C8\u09B0\u09BF \u0995\u09B0\u09C1\u09A8\u0964",
        "\u098F\u09AC\u09BE\u09B0 \u0997\u09CD\u09B0\u09C7\u09AD\u09BF\u09A4\u09C7 \u09B9\u09B2\u09C1\u09A6, \u09B2\u0999\u09CD\u0995\u09BE \u0997\u09C1\u0981\u09DC\u09CB \u098F\u09AC\u0982 \u09B8\u09BE\u09AE\u09BE\u09A8\u09CD\u09AF \u0997\u09B0\u09AE \u09AE\u09B6\u09B2\u09BE \u09A6\u09BF\u09DF\u09C7 \u09A4\u09C7\u09B2 \u0986\u09B2\u09BE\u09A6\u09BE \u09B9\u0993\u09DF\u09BE \u09AA\u09B0\u09CD\u09AF\u09A8\u09CD\u09A4 \u09AE\u09BE\u099D\u09BE\u09B0\u09BF \u0986\u0981\u099A\u09C7 \u0995\u09B7\u09BE\u09A8\u0964",
        "\u09A7\u09C0\u09B0\u09C7 \u09A7\u09C0\u09B0\u09C7 \u0995\u09BE\u099C\u09C1\u09AC\u09BE\u09A6\u09BE\u09AE \u09AC\u09BE\u099F\u09BE \u0993 \u09B9\u09BE\u09B2\u0995\u09BE \u0997\u09B0\u09AE \u099C\u09B2 \u09A6\u09BF\u09DF\u09C7 \u0997\u09CD\u09B0\u09C7\u09AD\u09BF \u0998\u09A8 \u09B9\u09A4\u09C7 \u09A6\u09BF\u09A8\u0964",
        "\u09B6\u09C7\u09B7\u09C7 \u09AA\u09A8\u09BF\u09B0\u09C7\u09B0 \u0995\u09BF\u0989\u09AC\u0997\u09C1\u09B2\u09CB \u09A6\u09BF\u09DF\u09C7 \u09AB\u09CB\u099F\u09BE\u09A8 \u098F\u09AC\u0982 \u0995\u09B8\u09C1\u09B0\u09BF \u09AE\u09C7\u09A5\u09BF \u0993 \u0995\u09CD\u09B0\u09BF\u09AE \u09A6\u09BF\u09DF\u09C7 \u09B8\u09C1\u09A8\u09CD\u09A6\u09B0 \u0995\u09B0\u09C7 \u09A8\u09BE\u09AE\u09BF\u09DF\u09C7 \u09A8\u09BF\u09A8\u0964"
      ];
      chefTips = [
        "\u09AA\u09A8\u09BF\u09B0 \u0997\u09CD\u09B0\u09C7\u09AD\u09BF \u09A6\u09C7\u0993\u09DF\u09BE\u09B0 \u09AA\u09B0 \u0996\u09C1\u09AC \u09AC\u09C7\u09B6\u09BF \u09AB\u09CB\u099F\u09BE\u09AC\u09C7\u09A8 \u09A8\u09BE, \u098F\u09A4\u09C7 \u09AA\u09A8\u09BF\u09B0\u09C7\u09B0 \u09A8\u09B0\u09AE \u09AD\u09BE\u09AC \u0995\u09AE\u09C7 \u09B6\u0995\u09CD\u09A4 \u09B9\u09DF\u09C7 \u09AF\u09BE\u0993\u09DF\u09BE\u09B0 \u0986\u09B6\u0999\u09CD\u0995\u09BE \u09A5\u09BE\u0995\u09C7\u0964",
        "\u099C\u09B2 \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0\u09C7\u09B0 \u09AA\u09B0\u09BF\u09AC\u09B0\u09CD\u09A4\u09C7 \u09B8\u09BE\u09AE\u09BE\u09A8\u09CD\u09AF \u09B9\u09BE\u09B2\u0995\u09BE \u0997\u09B0\u09AE \u09A6\u09C1\u09A7 \u09A6\u09BF\u09B2\u09C7 \u0997\u09CD\u09B0\u09C7\u09AD\u09BF\u09B0 \u09B8\u09CD\u09AC\u09BE\u09A6 \u09A6\u09C1\u09B0\u09CD\u09A6\u09BE\u09A8\u09CD\u09A4 \u09B0\u09BE\u099C\u0995\u09C0\u09DF \u09B9\u09DF\u0964"
      ];
    } else {
      recipeName = "Shahi Paneer Butter Masala";
      prepTime = "15 mins";
      cookTime = "25 mins";
      additionalIngredientsNeeded = ["Butter / Ghee", "Cashew Paste", "Kasuri Methi", "Fresh Cream", "Salt & Sugar"];
      instructions = [
        "Cut paneer into neat cubes and soak in warm water for 5 minutes to keep them soft.",
        "Heat butter or oil in a pan, saut\xE9 chopped onions, ginger-garlic paste, and tomatoes until soft.",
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
  } else if (has("chicken")) {
    matchingIngredientsUsed.push(ingredients.find((i) => i.toLowerCase().includes("chicken")) || (lang === "Bengali" ? "\u099A\u09BF\u0995\u09C7\u09A8" : "Chicken"));
    if (has("potato")) matchingIngredientsUsed.push(ingredients.find((i) => i.toLowerCase().includes("potato")) || "Potato");
    if (has("onion")) matchingIngredientsUsed.push(ingredients.find((i) => i.toLowerCase().includes("onion")) || "Onion");
    if (lang === "Bengali") {
      recipeName = "\u0990\u09A4\u09BF\u09B9\u09CD\u09AF\u09AC\u09BE\u09B9\u09C0 \u0995\u09DC\u09BE\u0987 \u099A\u09BF\u0995\u09C7\u09A8 \u0995\u09BE\u09B0\u09BF (Classic Chicken Curry)";
      prepTime = "\u09E8\u09E6 \u09AE\u09BF\u09A8\u09BF\u099F";
      cookTime = "\u09E9\u09E6 \u09AE\u09BF\u09A8\u09BF\u099F";
      additionalIngredientsNeeded = ["\u09B8\u09B0\u09CD\u09B7\u09C7\u09B0 \u09A4\u09C7\u09B2", "\u099F\u0995 \u09A6\u0987", "\u0997\u09B0\u09AE \u09AE\u09B6\u09B2\u09BE \u0997\u09C1\u0981\u09DC\u09CB", "\u09B0\u09B8\u09C1\u09A8-\u0986\u09A6\u09BE \u09AC\u09BE\u099F\u09BE", "\u09B2\u09AC\u09A3 \u0993 \u0995\u09BE\u09B6\u09CD\u09AE\u09C0\u09B0\u09BF \u09B2\u0999\u09CD\u0995\u09BE"];
      instructions = [
        "\u099A\u09BF\u0995\u09C7\u09A8 \u09A7\u09C1\u09DF\u09C7 \u099F\u0995 \u09A6\u0987, \u09B9\u09B2\u09C1\u09A6, \u09B2\u0999\u09CD\u0995\u09BE \u0997\u09C1\u0981\u09DC\u09CB \u098F\u09AC\u0982 \u09B8\u09B0\u09CD\u09B7\u09C7\u09B0 \u09A4\u09C7\u09B2 \u09A6\u09BF\u09DF\u09C7 \u09E9\u09E6 \u09AE\u09BF\u09A8\u09BF\u099F \u09AE\u09CD\u09AF\u09BE\u09B0\u09BF\u09A8\u09C7\u099F \u0995\u09B0\u09C7 \u09B0\u09BE\u0996\u09C1\u09A8\u0964",
        "\u0995\u09DC\u09BE\u0987\u09A4\u09C7 \u09B8\u09B0\u09CD\u09B7\u09C7\u09B0 \u09A4\u09C7\u09B2 \u0997\u09B0\u09AE \u0995\u09B0\u09C7 \u0986\u09B2\u09C1 \u09B8\u09CB\u09A8\u09BE\u09B2\u09C0 \u0995\u09B0\u09C7 \u09AD\u09C7\u099C\u09C7 \u09A4\u09C1\u09B2\u09C7 \u09A8\u09BF\u09A8\u0964 \u098F\u09AC\u09BE\u09B0 \u09AA\u09C7\u0981\u09DF\u09BE\u099C \u0995\u09C1\u099A\u09BF \u09A6\u09BF\u09DF\u09C7 \u09B2\u09BE\u09B2\u099A\u09C7 \u09B9\u0993\u09DF\u09BE \u09AA\u09B0\u09CD\u09AF\u09A8\u09CD\u09A4 \u09AD\u09BE\u099C\u09C1\u09A8\u0964",
        "\u0986\u09A6\u09BE-\u09B0\u09B8\u09C1\u09A8 \u09AC\u09BE\u099F\u09BE \u0993 \u099F\u09AE\u09C7\u099F\u09CB \u09AA\u09C7\u09B8\u09CD\u099F \u09A6\u09BF\u09DF\u09C7 \u09AE\u09B6\u09B2\u09BE \u0995\u09B7\u09BF\u09DF\u09C7 \u09AE\u09CD\u09AF\u09BE\u09B0\u09BF\u09A8\u09C7\u099F \u0995\u09B0\u09BE \u09AE\u09C1\u09B0\u0997\u09BF\u09B0 \u09AE\u09BE\u0982\u09B8 \u0993 \u09AD\u09BE\u099C\u09BE \u0986\u09B2\u09C1 \u0995\u09B7\u09BE\u09A8\u0964",
        "\u09AE\u09BE\u0982\u09B8 \u09B8\u09C7\u09A6\u09CD\u09A7 \u09B9\u09DF\u09C7 \u0997\u09CD\u09B0\u09C7\u09AD\u09BF \u0998\u09A8 \u09B9\u09DF\u09C7 \u098F\u09B2\u09C7 \u09B8\u09BE\u09AE\u09BE\u09A8\u09CD\u09AF \u0997\u09B0\u09AE \u099C\u09B2 \u09A6\u09BF\u09DF\u09C7 \u0995\u09AE \u0986\u0981\u099A\u09C7 \u09E7\u09E6 \u09AE\u09BF\u09A8\u09BF\u099F \u09B0\u09BE\u09A8\u09CD\u09A8\u09BE \u0995\u09B0\u09C1\u09A8 \u098F\u09AC\u0982 \u0997\u09B0\u09AE \u09AE\u09B6\u09B2\u09BE \u099B\u09DC\u09BF\u09DF\u09C7 \u09AA\u09B0\u09BF\u09AC\u09C7\u09B6\u09A8 \u0995\u09B0\u09C1\u09A8\u0964"
      ];
      chefTips = [
        "\u09AE\u09C1\u09B0\u0997\u09BF\u09B0 \u09AE\u09BE\u0982\u09B8 \u0995\u09B7\u09BE\u09A8\u09CB\u09B0 \u09B8\u09AE\u09DF \u099C\u09B2 \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0 \u09A8\u09BE \u0995\u09B0\u09C7 \u09A2\u09BE\u0995\u09BE \u09A6\u09BF\u09DF\u09C7 \u09A6\u09BF\u09DF\u09C7 \u09B0\u09BE\u09A8\u09CD\u09A8\u09BE \u0995\u09B0\u09B2\u09C7 \u09AE\u09BE\u0982\u09B8\u09C7\u09B0 \u09AD\u09C7\u09A4\u09B0 \u09AE\u09B6\u09B2\u09BE \u09AD\u09BE\u09B2\u09CB \u09A2\u09CB\u0995\u09C7 \u0993 \u09A8\u09B0\u09AE \u09A5\u09BE\u0995\u09C7\u0964",
        "\u0997\u09CD\u09B0\u09C7\u09AD\u09BF \u09A4\u09C8\u09B0\u09BF \u0995\u09B0\u09A4\u09C7 \u09B8\u09AC\u09B8\u09AE\u09DF \u09B9\u09BE\u09B2\u0995\u09BE \u0997\u09B0\u09AE \u099C\u09B2 \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0 \u0995\u09B0\u09C1\u09A8, \u098F\u09A4\u09C7 \u09B0\u09BE\u09A8\u09CD\u09A8\u09BE\u09B0 \u09A8\u09BF\u0996\u09C1\u0981\u09A4 \u099F\u09C7\u0995\u09CD\u09B8\u099A\u09BE\u09B0 \u09AC\u099C\u09BE\u09DF \u09A5\u09BE\u0995\u09C7\u0964"
      ];
    } else {
      recipeName = "Traditional Homestyle Chicken Curry";
      prepTime = "20 mins";
      cookTime = "30 mins";
      additionalIngredientsNeeded = ["Mustard Oil", "Yogurt", "Ginger-Garlic Paste", "Garam Masala", "Kashmiri Red Chilli"];
      instructions = [
        "Marinate the chicken with yogurt, turmeric, red chilli powder, and a dash of mustard oil for 30 minutes.",
        "Heat mustard oil in a solid-bottom kadai. Fry peeled potato halves till golden and set aside.",
        "In the same oil, add bay leaf, whole cumin seeds, and saut\xE9 onions until deeply caramelized.",
        "Add ginger-garlic paste and tomatoes. Saut\xE9 until oil begins to separate from the spice base.",
        "Add marinated chicken and potatoes, stir well, cover, and let it cook in its own juices on medium heat.",
        "Pour in a cup of hot water, simmer for 15 minutes, and finish with fresh coriander and a pinch of garam masala."
      ];
      chefTips = [
        "Caramelizing the onions slowly is the real secret of that gorgeous dark golden gravy color.",
        "Adding hot water instead of cold water prevents the cooking process from stalling, keeping chicken tender."
      ];
    }
  } else if (has("fish")) {
    matchingIngredientsUsed.push(ingredients.find((i) => i.toLowerCase().includes("fish")) || (lang === "Bengali" ? "\u09AE\u09BE\u099B" : "Fish"));
    if (has("potato")) matchingIngredientsUsed.push("Potato");
    if (has("mustard oil")) matchingIngredientsUsed.push("Mustard Oil");
    if (lang === "Bengali") {
      recipeName = "\u09AC\u09BE\u0999\u09BE\u09B2\u09BF \u09B8\u09CD\u099F\u09BE\u0987\u09B2 \u09B0\u09C1\u0987 \u09AE\u09BE\u099B\u09C7\u09B0 \u09AA\u09BE\u09A4\u09B2\u09BE \u099D\u09CB\u09B2 (Traditional Fish Curry)";
      prepTime = "\u09E7\u09EB \u09AE\u09BF\u09A8\u09BF\u099F";
      cookTime = "\u09E7\u09EB \u09AE\u09BF\u09A8\u09BF\u099F";
      additionalIngredientsNeeded = ["\u0995\u09BE\u09B2\u09CB \u099C\u09BF\u09B0\u09C7", "\u09B9\u09B2\u09C1\u09A6 \u0997\u09C1\u0981\u09DC\u09CB", "\u099C\u09BF\u09B0\u09C7 \u0997\u09C1\u0981\u09DC\u09CB", "\u09B8\u09B0\u09CD\u09B7\u09C7\u09B0 \u09A4\u09C7\u09B2", "\u09B8\u09AC\u09C1\u099C \u09B2\u0999\u09CD\u0995\u09BE", "\u09B2\u09AC\u09A3"];
      instructions = [
        "\u09AE\u09BE\u099B\u09C7\u09B0 \u099F\u09C1\u0995\u09B0\u09CB\u0997\u09C1\u09B2\u09CB \u09A8\u09C1\u09A8 \u0993 \u09B9\u09B2\u09C1\u09A6 \u09AE\u09BE\u0996\u09BF\u09AF\u09BC\u09C7 \u09E7\u09E6 \u09AE\u09BF\u09A8\u09BF\u099F \u09B0\u09C7\u0996\u09C7 \u09A6\u09BF\u09A8\u0964",
        "\u0995\u09DC\u09BE\u0987\u09A4\u09C7 \u09B8\u09B0\u09CD\u09B7\u09C7\u09B0 \u09A4\u09C7\u09B2 \u09A7\u09CB\u0981\u09DF\u09BE \u0993\u09A0\u09BE \u09AA\u09B0\u09CD\u09AF\u09A8\u09CD\u09A4 \u0997\u09B0\u09AE \u0995\u09B0\u09C7 \u09AE\u09BE\u099B\u09C7\u09B0 \u099F\u09C1\u0995\u09B0\u09CB\u0997\u09C1\u09B2\u09CB \u09A6\u09C1'\u09AA\u09BF\u09A0 \u09B2\u09BE\u09B2\u099A\u09C7 \u0995\u09B0\u09C7 \u09AD\u09C7\u099C\u09C7 \u09A4\u09C1\u09B2\u09C7 \u09B0\u09BE\u0996\u09C1\u09A8\u0964",
        "\u0993\u0987 \u09A4\u09C7\u09B2\u09C7\u0987 \u09B2\u09AE\u09CD\u09AC\u09BE \u0995\u09B0\u09C7 \u0995\u09BE\u099F\u09BE \u0986\u09B2\u09C1 \u09AD\u09C7\u099C\u09C7 \u09A8\u09BF\u09DF\u09C7 \u0995\u09BE\u09B2\u09CB \u099C\u09BF\u09B0\u09C7 \u0993 \u0995\u09BE\u0981\u099A\u09BE \u09B2\u0999\u09CD\u0995\u09BE \u09AB\u09CB\u09DC\u09A8 \u09A6\u09BF\u09A8\u0964",
        "\u09B9\u09B2\u09C1\u09A6, \u099C\u09BF\u09B0\u09C7 \u0993 \u09B2\u0999\u09CD\u0995\u09BE \u0997\u09C1\u0981\u09DC\u09CB \u09B8\u09BE\u09AE\u09BE\u09A8\u09CD\u09AF \u099C\u09B2\u09C7 \u0997\u09C1\u09B2\u09C7 \u0995\u09DC\u09BE\u0987\u09A4\u09C7 \u09A2\u09C7\u09B2\u09C7 \u09A6\u09BF\u09A8 \u098F\u09AC\u0982 \u09AD\u09BE\u09B2\u09CB \u0995\u09B0\u09C7 \u0995\u09B7\u09BE\u09A8\u0964",
        "\u099D\u09CB\u09B2 \u09B8\u09C1\u0997\u09A8\u09CD\u09A7 \u099B\u09DC\u09BE\u09B2\u09C7 \u0997\u09B0\u09AE \u099C\u09B2 \u09A6\u09BF\u09A8\u0964 \u099D\u09CB\u09B2 \u09AB\u09C1\u099F\u09B2\u09C7 \u09AE\u09BE\u099B\u09C7\u09B0 \u099F\u09C1\u0995\u09B0\u09CB\u0997\u09C1\u09B2\u09CB \u09A6\u09BF\u09DF\u09C7 \u09EB \u09AE\u09BF\u09A8\u09BF\u099F \u09AB\u09C1\u099F\u09BF\u09DF\u09C7 \u09A8\u09BE\u09AE\u09BF\u09DF\u09C7 \u09A8\u09BF\u09A8\u0964"
      ];
      chefTips = [
        "\u09AE\u09BE\u099B \u09AD\u09BE\u099C\u09BE\u09B0 \u09B8\u09AE\u09DF \u09A4\u09C7\u09B2 \u0985\u09AC\u09B6\u09CD\u09AF\u0987 \u0996\u09C1\u09AC \u09AD\u09BE\u09B2\u09CB \u0995\u09B0\u09C7 \u0997\u09B0\u09AE \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7, \u09A4\u09BE \u09A8\u09BE \u09B9\u09B2\u09C7 \u09AE\u09BE\u099B \u0995\u09DC\u09BE\u0987\u09A4\u09C7 \u09B2\u09C7\u0997\u09C7 \u09AD\u09C7\u0999\u09C7 \u09AF\u09C7\u09A4\u09C7 \u09AA\u09BE\u09B0\u09C7\u0964",
        "\u09A8\u09BE\u09AE\u09BE\u09A8\u09CB\u09B0 \u0986\u0997\u09C7 \u0995\u09BE\u0981\u099A\u09BE \u09B8\u09B0\u09CD\u09B7\u09C7\u09B0 \u09A4\u09C7\u09B2 \u0989\u09AA\u09B0 \u09A5\u09C7\u0995\u09C7 \u099B\u09DC\u09BF\u09DF\u09C7 \u09A6\u09BF\u09B2\u09C7 \u09B8\u09CD\u09AC\u09BE\u09A6 \u0985\u09A8\u09C7\u0995 \u09AC\u09C7\u09DC\u09C7 \u09AF\u09BE\u09DF\u0964"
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
        "Mix turmeric, cumin powder, and red chilli powder in 3 tbsp water. Pour into the pan and saut\xE9 until aromatic.",
        "Add fried potatoes and 1.5 cups of hot water. Let it boil, cover, and cook until potatoes are tender.",
        "Slide the fried fish back into the simmering gravy, boil for 5 minutes, and garnish with fresh cilantro."
      ];
      chefTips = [
        "Ensure the mustard oil is hot enough (raising white smoke) so the fish doesn't stick or disintegrate.",
        "Drizzling a teaspoon of raw mustard oil right before switching off the gas adds a beautiful punchy aroma."
      ];
    }
  } else if (has("eggs") || has("egg")) {
    matchingIngredientsUsed.push(ingredients.find((i) => i.toLowerCase().includes("egg")) || (lang === "Bengali" ? "\u09A1\u09BF\u09AE" : "Eggs"));
    if (has("potato")) matchingIngredientsUsed.push("Potato");
    if (has("tomato")) matchingIngredientsUsed.push("Tomato");
    if (lang === "Bengali") {
      recipeName = "\u09A7\u09BE\u09AC\u09BE \u09B8\u09CD\u099F\u09BE\u0987\u09B2 \u09A1\u09BF\u09AE \u09AE\u09B6\u09B2\u09BE \u0995\u09B7\u09BE (Spicy Egg Curry)";
      prepTime = "\u09E7\u09E6 \u09AE\u09BF\u09A8\u09BF\u099F";
      cookTime = "\u09E7\u09EB \u09AE\u09BF\u09A8\u09BF\u099F";
      additionalIngredientsNeeded = ["\u09B0\u09B8\u09C1\u09A8 \u0995\u09C1\u099A\u09BF", "\u09AA\u09C7\u0981\u09AF\u09BC\u09BE\u099C \u09AC\u09BE\u099F\u09BE", "\u0986\u09A6\u09BE \u09AA\u09C7\u09B8\u09CD\u099F", "\u0997\u09B0\u09AE \u09AE\u09B6\u09B2\u09BE", "\u09A4\u09C7\u09B2 \u0993 \u09B2\u09AC\u09A3"];
      instructions = [
        "\u09A1\u09BF\u09AE \u09B8\u09C7\u09A6\u09CD\u09A7 \u0995\u09B0\u09C7 \u0996\u09CB\u09B8\u09BE \u099B\u09BE\u09DC\u09BF\u09DF\u09C7 \u099B\u09C1\u09B0\u09BF \u09A6\u09BF\u09DF\u09C7 \u09B9\u09BE\u09B2\u0995\u09BE \u099A\u09BF\u09B0\u09C7 \u09A8\u09BF\u09DF\u09C7 \u09B8\u09BE\u09AE\u09BE\u09A8\u09CD\u09AF \u09B9\u09B2\u09C1\u09A6 \u09A6\u09BF\u09DF\u09C7 \u09B9\u09BE\u09B2\u0995\u09BE \u09AD\u09C7\u099C\u09C7 \u09A8\u09BF\u09A8\u0964",
        "\u0995\u09DC\u09BE\u0987\u09A4\u09C7 \u09A4\u09C7\u09B2 \u0997\u09B0\u09AE \u0995\u09B0\u09C7 \u09AA\u09C7\u0981\u09DF\u09BE\u099C \u0995\u09C1\u099A\u09BF \u09B2\u09BE\u09B2\u099A\u09C7 \u0995\u09B0\u09C7 \u09AD\u09C7\u099C\u09C7 \u0986\u09A6\u09BE-\u09B0\u09B8\u09C1\u09A8 \u09AC\u09BE\u099F\u09BE \u0993 \u099F\u09AE\u09C7\u099F\u09CB \u09AA\u09C7\u09B8\u09CD\u099F \u0995\u09B7\u09BE\u09A8\u0964",
        "\u09B9\u09B2\u09C1\u09A6, \u09A7\u09A8\u09C7 \u0993 \u09B2\u0999\u09CD\u0995\u09BE \u0997\u09C1\u0981\u09DC\u09CB \u099B\u09DC\u09BF\u09DF\u09C7 \u09AD\u09BE\u09B2\u09CB \u0995\u09B0\u09C7 \u09AE\u09B6\u09B2\u09BE \u0995\u09B7\u09BF\u09DF\u09C7 \u09B8\u09C7\u09A6\u09CD\u09A7 \u0986\u09B2\u09C1 \u0993 \u09A1\u09BF\u09AE \u09AF\u09CB\u0997 \u0995\u09B0\u09C1\u09A8\u0964",
        "\u09AE\u09B6\u09B2\u09BE\u09B0 \u09B8\u09BE\u09A5\u09C7 \u09A1\u09BF\u09AE \u09EB \u09AE\u09BF\u09A8\u09BF\u099F \u0995\u09B7\u09BF\u09DF\u09C7 \u09B8\u09BE\u09AE\u09BE\u09A8\u09CD\u09AF \u0989\u09B7\u09CD\u09A3 \u099C\u09B2 \u09A6\u09BF\u09DF\u09C7 \u09AE\u09BE\u099D\u09BE\u09B0\u09BF \u0986\u0981\u099A\u09C7 \u09E7\u09E6 \u09AE\u09BF\u09A8\u09BF\u099F \u09B0\u09BE\u09A8\u09CD\u09A8\u09BE \u0995\u09B0\u09C1\u09A8\u0964"
      ];
      chefTips = [
        "\u09A1\u09BF\u09AE \u09AD\u09BE\u099C\u09BE\u09B0 \u0986\u0997\u09C7 \u09B9\u09BE\u09B2\u0995\u09BE \u099A\u09BF\u09B0\u09C7 \u09A6\u09BF\u09B2\u09C7 \u09A4\u09C7\u09B2 \u09AB\u09CB\u099F\u09C7 \u09A8\u09BE \u098F\u09AC\u0982 \u09AE\u09B6\u09B2\u09BE \u0985\u09A8\u09C7\u0995 \u09B8\u09B9\u099C\u09C7 \u09A1\u09BF\u09AE\u09C7\u09B0 \u09AD\u09C7\u09A4\u09B0\u09C7 \u09A2\u09CB\u0995\u09C7\u0964",
        "\u098F\u0995 \u099A\u09BE\u09AE\u099A \u0998\u09BF \u09B6\u09C7\u09B7\u09C7 \u099B\u09DC\u09BE\u09B2\u09C7 \u09A1\u09BF\u09AE\u09C7\u09B0 \u09A4\u09B0\u0995\u09BE\u09B0\u09BF \u099A\u09AE\u09CE\u0995\u09BE\u09B0 \u09B8\u09C1\u09B8\u09CD\u09AC\u09BE\u09A6\u09C1 \u09B9\u09DF\u0964"
      ];
    } else {
      recipeName = "Dhaba Style Spicy Egg Curry";
      prepTime = "10 mins";
      cookTime = "15 mins";
      additionalIngredientsNeeded = ["Boiled Eggs", "Bay Leaf", "Onion-Ginger-Garlic Paste", "Garam Masala", "Ghee/Oil", "Salt"];
      instructions = [
        "Boil eggs, peel them, and make small slits with a knife. Fry in hot oil with a pinch of turmeric.",
        "In the same pan, heat oil, temper with cumin and bay leaf, then add finely chopped onions.",
        "Saut\xE9 onion until translucent, add ginger-garlic paste and tomatoes. Fry until smooth.",
        "Add turmeric, coriander powder, red chilli powder, and salt. Saut\xE9 the spices wonderfully.",
        "Add the fried eggs and potatoes, toss for 2 minutes to coat with spices. Pour 1 cup of hot water and simmer.",
        "Stir in garam masala and freshly chopped coriander leaves. Serve hot with steamed rice."
      ];
      chefTips = [
        "Slitting the eggs prevents them from bursting in hot oil and lets the warm gravy penetrate deep inside.",
        "Finishing with a teaspoon of pure ghee enhances the rustic Dhaba flavors instantly."
      ];
    }
  } else if (has("cauliflower") || has("potato") && has("tomato")) {
    if (has("cauliflower")) matchingIngredientsUsed.push("Cauliflower");
    if (has("potato")) matchingIngredientsUsed.push("Potato");
    if (has("tomato")) matchingIngredientsUsed.push("Tomato");
    if (lang === "Bengali") {
      recipeName = "\u09B6\u09BE\u09B9\u09BF \u0986\u09B2\u09C1 \u09AB\u09C1\u09B2\u0995\u09AA\u09BF\u09B0 \u09A1\u09BE\u09B2\u09A8\u09BE (Aloo Gobi Shahi)";
      prepTime = "\u09E7\u09E6 \u09AE\u09BF\u09A8\u09BF\u099F";
      cookTime = "\u09E7\u09EB \u09AE\u09BF\u09A8\u09BF\u099F";
      additionalIngredientsNeeded = ["\u099C\u09BF\u09B0\u09BE \u09AB\u09CB\u09DC\u09A8", "\u0986\u09A6\u09BE \u09AC\u09BE\u099F\u09BE", "\u099C\u09BF\u09B0\u09BE \u0997\u09C1\u0981\u09DC\u09CB", "\u0997\u09B0\u09AE \u09AE\u09B6\u09B2\u09BE", "\u09B8\u09B0\u09CD\u09B7\u09C7\u09B0 \u09A4\u09C7\u09B2", "\u09B2\u09AC\u09A3 \u0993 \u09B8\u09BE\u09AE\u09BE\u09A8\u09CD\u09AF \u099A\u09BF\u09A8\u09BF"];
      instructions = [
        "\u09AB\u09C1\u09B2\u0995\u09AA\u09BF \u0995\u09C7\u099F\u09C7 \u09AD\u09BE\u09AA\u09BF\u09DF\u09C7 \u099C\u09B2 \u099D\u09B0\u09BF\u09DF\u09C7 \u09A8\u09BF\u09A8 \u098F\u09AC\u0982 \u0995\u09DC\u09BE\u0987\u09A4\u09C7 \u09B8\u09CB\u09A8\u09BE\u09B2\u09C0 \u0995\u09B0\u09C7 \u09AD\u09C7\u099C\u09C7 \u09A4\u09C1\u09B2\u09C7 \u09B0\u09BE\u0996\u09C1\u09A8\u0964",
        "\u0995\u09DC\u09BE\u0987\u09A4\u09C7 \u0986\u09A6\u09BE \u0995\u09C1\u099A\u09BF \u0993 \u099F\u09AE\u09C7\u099F\u09CB \u09A6\u09BF\u09DF\u09C7 \u09B8\u09BE\u09AE\u09BE\u09A8\u09CD\u09AF \u09B9\u09B2\u09C1\u09A6 \u0993 \u099C\u09BF\u09B0\u09BE \u0997\u09C1\u0981\u09DC\u09CB \u0995\u09B7\u09BF\u09DF\u09C7 \u0986\u09B2\u09C1 \u0993 \u0995\u09CB\u09AA\u09BF \u09AF\u09CB\u0997 \u0995\u09B0\u09C1\u09A8\u0964",
        "\u09B8\u09CD\u09AC\u09BE\u09A6\u09AE\u09A4\u09CB \u09A8\u09C1\u09A8 \u0993 \u098F\u0995 \u099A\u09BF\u09AE\u099F\u09BF \u099A\u09BF\u09A8\u09BF \u09A6\u09BF\u09DF\u09C7 \u09B8\u09AC\u099C\u09BF\u0997\u09C1\u09B2\u09CB \u09AE\u09B6\u09B2\u09BE\u09B0 \u09B8\u09BE\u09A5\u09C7 \u09AD\u09BE\u09B2\u09CB \u0995\u09B0\u09C7 \u09A8\u09BE\u09DC\u09C1\u09A8\u0964",
        "\u09E7 \u0995\u09BE\u09AA \u0997\u09B0\u09AE \u099C\u09B2 \u09A6\u09BF\u09DF\u09C7 \u09AE\u09BE\u099D\u09BE\u09B0\u09BF \u0986\u0981\u099A\u09C7 \u09A2\u09BE\u0995\u09BE \u09A6\u09BF\u09DF\u09C7 \u09B8\u09AC\u099C\u09BF \u09B8\u09C7\u09A6\u09CD\u09A7 \u09B9\u09A4\u09C7 \u09A6\u09BF\u09A8\u0964 \u09B6\u09C7\u09B7\u09C7 \u0998\u09BF \u0993 \u0997\u09B0\u09AE \u09AE\u09B6\u09B2\u09BE \u099B\u09DC\u09BF\u09DF\u09C7 \u09A8\u09BE\u09AE\u09BE\u09A8\u0964"
      ];
      chefTips = [
        "\u09AB\u09C1\u09B2\u0995\u09AA\u09BF \u09B0\u09BE\u09A8\u09CD\u09A8\u09BE\u09B0 \u0986\u0997\u09C7 \u09AD\u09BE\u09AA\u09BF\u09DF\u09C7 \u09A8\u09BF\u09B2\u09C7 \u0997\u09CD\u09AF\u09BE\u09B8 \u09B9\u0993\u09DF\u09BE\u09B0 \u09AD\u09DF \u0995\u09AE \u09A5\u09BE\u0995\u09C7 \u098F\u09AC\u0982 \u098F\u09B0 \u09B8\u09C1\u0997\u09A8\u09CD\u09A7 \u0985\u09A8\u09C7\u0995 \u09AC\u09C7\u09B6\u09BF \u0986\u0995\u09B0\u09CD\u09B7\u09A3\u09C0\u09DF \u09B9\u09DF\u0964",
        "\u0985\u09B2\u09CD\u09AA \u099A\u09BF\u09A8\u09BF \u09A6\u09BF\u09B2\u09C7 \u09B8\u09AC\u099C\u09BF\u09B0 \u09A8\u09CB\u09A8\u09A4\u09BE-\u099D\u09BE\u09B2 \u09B8\u09CD\u09AC\u09BE\u09A6\u09C7\u09B0 \u099A\u09AE\u09CE\u0995\u09BE\u09B0 \u09AD\u09BE\u09B0\u09B8\u09BE\u09AE\u09CD\u09AF \u09A4\u09C8\u09B0\u09BF \u09B9\u09DF\u0964"
      ];
    } else {
      recipeName = "Shahi Aloo Gobi Masala";
      prepTime = "10 mins";
      cookTime = "15 mins";
      additionalIngredientsNeeded = ["Cumin Seeds", "Ginger Paste", "Cumin Powder", "Garam Masala", "Mustard Oil / Ghee", "Salt & Sugar"];
      instructions = [
        "Dismantle cauliflower into medium florets, blanch in boiling water with salt for 3 minutes, and drain.",
        "Heat oil in a pan, fry potato cubes and cauliflower florets separately until lightly golden. Set aside.",
        "Saut\xE9 cumin seeds, bay leaf, and ginger paste in the pan. Add chopped tomatoes and cook until soft.",
        "Stir in turmeric, cumin powder, red chilli powder, and salt. Saut\xE9 the spices wonderfully.",
        "Add the partially fried potato and cauliflower. Toss carefully so as not to break the tender florets.",
        "Add 1/2 cup of hot water, cover, and let it simmer on low heat for 10 minutes. Garnish with garam masala."
      ];
      chefTips = [
        "Blanching the cauliflower florets in lightly salted water reduces cooking time and clears strong plant smells.",
        "Adding a small pinch of sugar brightens up the aromatic flavors without making it overly sweet."
      ];
    }
  } else if (has("dal") || has("chole") || has("rajma")) {
    if (has("dal")) matchingIngredientsUsed.push("Dal");
    if (has("chole")) matchingIngredientsUsed.push("Chole");
    if (has("rajma")) matchingIngredientsUsed.push("Rajma");
    if (lang === "Bengali") {
      recipeName = "\u09A7\u09BE\u09AC\u09BE \u09B8\u09CD\u099F\u09BE\u0987\u09B2 \u09A1\u09BE\u09B2 \u09AB\u09CD\u09B0\u09BE\u0987 (Tadka Dal)";
      prepTime = "\u09E7\u09EB \u09AE\u09BF\u09A8\u09BF\u099F";
      cookTime = "\u09E8\u09E6 \u09AE\u09BF\u09A8\u09BF\u099F";
      additionalIngredientsNeeded = ["\u09B9\u09B2\u09C1\u09A6", "\u09B0\u09B8\u09C1\u09A8 \u0995\u09C1\u099A\u09BF", "\u09B8\u09AC\u09C1\u099C \u09B2\u0999\u09CD\u0995\u09BE", "\u099C\u09BF\u09B0\u09BE \u0993 \u09B9\u09BF\u0982", "\u0998\u09BF \u09AC\u09BE \u09AE\u09BE\u0996\u09A8"];
      instructions = [
        "\u09A1\u09BE\u09B2 \u09AD\u09BE\u09B2\u09CB \u0995\u09B0\u09C7 \u09A7\u09C1\u09DF\u09C7 \u09B8\u09BE\u09AE\u09BE\u09A8\u09CD\u09AF \u09A8\u09C1\u09A8 \u0993 \u09B9\u09B2\u09C1\u09A6 \u09A6\u09BF\u09DF\u09C7 \u09B8\u09C7\u09A6\u09CD\u09A7 \u0995\u09B0\u09C7 \u09B0\u09BE\u0996\u09C1\u09A8\u0964",
        "\u0995\u09DC\u09BE\u0987\u09A4\u09C7 \u0998\u09BF \u09AC\u09BE \u09A4\u09C7\u09B2 \u0997\u09B0\u09AE \u0995\u09B0\u09C7 \u09B6\u09C1\u0995\u09A8\u09CB \u09B2\u0999\u09CD\u0995\u09BE, \u09B0\u09B8\u09C1\u09A8 \u0995\u09C1\u099A\u09BF \u0993 \u09AA\u09C7\u0981\u09DF\u09BE\u099C \u09B8\u09BE\u09AE\u09BE\u09A8\u09CD\u09AF \u09B2\u09BE\u09B2 \u0995\u09B0\u09C7 \u09AD\u09BE\u099C\u09C1\u09A8\u0964",
        "\u099F\u09AE\u09C7\u099F\u09CB \u09AA\u09C7\u09B8\u09CD\u099F \u0995\u09B0\u09C7 \u09AE\u09B6\u09B2\u09BE\u09DF \u0995\u09B7\u09BF\u09DF\u09C7 \u0997\u09B0\u09AE \u09A1\u09BE\u09B2 \u0995\u09DC\u09BE\u0987\u09A4\u09C7 \u09A2\u09C7\u09B2\u09C7 \u09A6\u09BF\u09A8 \u0993 \u09B8\u09C1\u09B8\u09CD\u09AC\u09BE\u09A6\u09C1 \u0995\u09B0\u09C7 \u09AB\u09CB\u099F\u09BE\u09A8\u0964",
        "\u0985\u09A8\u09CD\u09AF \u099B\u09CB\u099F \u09B9\u09BE\u09A4\u09BE\u09DF \u0998\u09BF \u0997\u09B0\u09AE \u0995\u09B0\u09C7 \u099C\u09BF\u09B0\u09C7 \u0993 \u09B9\u09BF\u0982 \u09A6\u09BF\u09DF\u09C7 \u09A1\u09BE\u09B2\u09C7\u09B0 \u0989\u09AA\u09B0 \u09B6\u09C7\u09B7 \u09AB\u09CB\u09DC\u09A8 (Tadka) \u09A2\u09C7\u09B2\u09C7 \u09A6\u09BF\u09A8\u0964"
      ];
      chefTips = [
        "\u09A1\u09BE\u09B2 \u09AB\u09C1\u099F\u09C7 \u09A8\u09BE\u09AE\u09BE\u09A8\u09CB\u09B0 \u09A0\u09BF\u0995 \u0986\u0997\u09C7 \u09B8\u09BE\u09AE\u09BE\u09A8\u09CD\u09AF \u0995\u09B8\u09C1\u09B0\u09BF \u09AE\u09C7\u09A5\u09BF \u09B9\u09BE\u09A4\u09C7\u09B0 \u09A4\u09BE\u09B2\u09C1\u09A4\u09C7 \u0998\u09B7\u09C7 \u099B\u09DC\u09BF\u09DF\u09C7 \u09A6\u09BF\u09B2\u09C7 \u0996\u09BE\u0981\u099F\u09BF \u09AA\u09BE\u099E\u09CD\u099C\u09BE\u09AC\u09BF \u09A7\u09BE\u09AC\u09BE\u09B0 \u09B8\u09CD\u09AC\u09BE\u09A6 \u09AE\u09C7\u09B2\u09C7\u0964",
        "\u09A6\u09CD\u09AC\u09BF\u0997\u09C1\u09A3 \u09AB\u09CB\u09DC\u09A8\u09C7\u09B0 \u09B8\u09AE\u09DF \u09B9\u09BF\u0982 \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0 \u0995\u09B0\u09BE\u09B0 \u099A\u09C7\u09B7\u09CD\u099F\u09BE \u0995\u09B0\u09AC\u09C7\u09A8, \u098F\u09A4\u09C7 \u09A1\u09BE\u09B2 \u09B8\u09B9\u099C\u09C7 \u09B9\u099C\u09AE \u09B9\u09DF \u0993 \u09A6\u09C1\u09B0\u09CD\u09A6\u09BE\u09A8\u09CD\u09A4 \u0997\u09A8\u09CD\u09A7 \u099B\u09DC\u09BE\u09DF\u0964"
      ];
    } else {
      recipeName = "Dhaba Style Double Tadka Dal";
      prepTime = "15 mins";
      cookTime = "20 mins";
      additionalIngredientsNeeded = ["Turmeric & Salt", "Minced Garlic", "Whole Red Chillies", "Cumin & Hing", "Butter or Ghee"];
      instructions = [
        "Wash and pressure cook the lentils (dal) with a pinch of turmeric and salt until mushy.",
        "In a saucepan, heat ghee or butter. Saut\xE9 whole cumin, bay leaf, dry red chillies, and minced garlic.",
        "Add chopped onions and green chillies, fry till golden-brown, then stir in chopped tomatoes.",
        "Add cumin powder, red chilli powder, and cook until tomatoes turn soft. Pour in the boiled dal and stir.",
        "In a separate small ladle, heat aromatic ghee, splutter cumin and hing (asafoetida), and pour over the hot boiling dal. Serve immediately."
      ];
      chefTips = [
        "The double tadka (double tempering) technique gives the dal an incredibly rich and smokey commercial grade touch.",
        "Using a generous pinch of asafoetida (hing) in the second tempering aids wholesome digestion and opens up smell profile."
      ];
    }
  } else {
    matchingIngredientsUsed = ingredients.slice(0, 3);
    if (matchingIngredientsUsed.length === 0) {
      matchingIngredientsUsed = lang === "Bengali" ? ["\u0986\u09B2\u09C1"] : ["Potato"];
    }
    if (lang === "Bengali") {
      recipeName = "\u0990\u09A4\u09BF\u09B9\u09CD\u09AF\u09AC\u09BE\u09B9\u09C0 \u0986\u09B2\u09C1-\u099C\u09BF\u09B0\u09C7 \u09AC\u09BE\u09B9\u09BE\u09B0\u09BF \u09A4\u09B0\u0995\u09BE\u09B0\u09BF (Aromatic Jeera Aloo)";
      prepTime = "\u09E7\u09E6 \u09AE\u09BF\u09A8\u09BF\u099F";
      cookTime = "\u09E7\u09E8 \u09AE\u09BF\u09A8\u09BF\u099F";
      additionalIngredientsNeeded = ["\u0997\u09CB\u099F\u09BE \u099C\u09BF\u09B0\u09C7", "\u09B9\u09B2\u09C1\u09A6 \u0997\u09C1\u0981\u09DC\u09CB", "\u09B2\u0999\u09CD\u0995\u09BE \u0997\u09C1\u0981\u09DC\u09CB", "\u09A4\u09C7\u09B2 \u0993 \u09B2\u09AC\u09A3"];
      instructions = [
        "\u0986\u09B2\u09C1\u0997\u09C1\u09B2\u09CB \u09A1\u09C1\u09AE\u09CB \u0995\u09B0\u09C7 \u0995\u09C7\u099F\u09C7 \u09B8\u09C7\u09A6\u09CD\u09A7 \u09AC\u09BE \u09B8\u09CB\u09A8\u09BE\u09B2\u09C0 \u0995\u09B0\u09C7 \u09AD\u09C7\u099C\u09C7 \u09A8\u09BF\u09A8\u0964",
        "\u098F\u0995\u099F\u09BF \u0995\u09DC\u09BE\u0987\u09A4\u09C7 \u09B8\u09B0\u09CD\u09B7\u09C7\u09B0 \u09A4\u09C7\u09B2 \u0997\u09B0\u09AE \u0995\u09B0\u09C7 \u098F\u0995\u099F\u09C1 \u09AC\u09C7\u09B6\u09BF \u09AA\u09B0\u09BF\u09AE\u09BE\u09A3 \u0997\u09CB\u099F\u09BE \u099C\u09BF\u09B0\u09C7 \u09AB\u09CB\u09DC\u09A8 \u09A6\u09BF\u09A8\u0964",
        "\u099C\u09BF\u09B0\u09C7 \u09AB\u09C1\u099F\u09B2\u09C7 \u0986\u09A6\u09BE \u0995\u09C1\u099A\u09BF \u0993 \u0995\u09BE\u0981\u099A\u09BE \u09B2\u0999\u09CD\u0995\u09BE \u099A\u09C7\u09B0\u09BE \u09A6\u09BF\u09DF\u09C7 \u0986\u09B2\u09C1\u0997\u09C1\u09B2\u09CB \u099B\u09C7\u09DC\u09C7 \u0995\u09B7\u09BE\u09A8\u0964",
        "\u09B2\u09AC\u09A3, \u09B9\u09B2\u09C1\u09A6 \u0997\u09C1\u0981\u09DC\u09CB \u0993 \u09B2\u0999\u09CD\u0995\u09BE \u0997\u09C1\u0981\u09DC\u09CB \u099B\u09DC\u09BF\u09DF\u09C7 \u09AE\u09BE\u099D\u09BE\u09B0\u09BF \u0986\u0981\u099A\u09C7 \u09EB \u09AE\u09BF\u09A8\u09BF\u099F \u09B0\u09BE\u09A8\u09CD\u09A8\u09BE \u0995\u09B0\u09C7 \u09A7\u09A8\u09C7\u09AA\u09BE\u09A4\u09BE \u099B\u09DC\u09BF\u09DF\u09C7 \u09A8\u09BE\u09AE\u09BE\u09A8\u0964"
      ];
      chefTips = [
        "\u099C\u09BF\u09B0\u09C7 \u0986\u09B2\u09C1 \u09AC\u09BE\u09A8\u09BE\u09A8\u09CB\u09B0 \u09B8\u09AE\u09DF \u0997\u09CB\u099F\u09BE \u099C\u09BF\u09B0\u09C7 \u09AF\u09BE\u09A4\u09C7 \u09AA\u09C1\u09DC\u09C7 \u0995\u09BE\u09B2\u09CB \u09A8\u09BE \u09B9\u09DF\u09C7 \u09AF\u09BE\u09DF \u09B8\u09C7\u09A6\u09BF\u0995\u09C7 \u0996\u09C7\u09AF\u09BC\u09BE\u09B2 \u09B0\u09BE\u0996\u09AC\u09C7\u09A8, \u09B9\u09BE\u09B2\u0995\u09BE \u09B8\u09CB\u09A8\u09BE\u09B2\u09C0 \u099C\u09BF\u09B0\u09C7\u09B0 \u09B8\u09C1\u09AC\u09BE\u09B8 \u0985\u09B8\u09BE\u09A7\u09BE\u09B0\u09A3\u0964"
      ];
    } else {
      recipeName = "Aromatic Homestyle Jeera Aloo";
      prepTime = "10 mins";
      cookTime = "12 mins";
      additionalIngredientsNeeded = ["Whole Cumin Seeds", "Turmeric Powder", "Amchur / Lemon juice", "Oil / Ghee", "Salt & Chilli"];
      instructions = [
        "Boil potatoes, peel them, and dice into medium cubes.",
        "Heat ghee or cooking oil in a pan. Add a generous amount of whole cumin seeds and let them splutter.",
        "Toss in ginger juliennes and slit green chillies, saut\xE9 for 30 seconds.",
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
app.post("/api/recipe", async (req, res) => {
  const { ingredients, language } = req.body;
  const lang = language === "Bengali" ? "Bengali" : "English";
  if (!ingredients || !Array.isArray(ingredients) || ingredients.length === 0) {
    return res.status(400).json({ error: "Please select at least one ingredient to seek culinary guidance." });
  }
  const sortedIngredients = [...ingredients].map((x) => x.trim().toLowerCase()).sort();
  const cacheKey = `${sortedIngredients.join(",")}:${lang}`;
  if (recipeCache.has(cacheKey)) {
    console.log(`[Cache Hit] Serving memoized recipe from local server context for: ${cacheKey}`);
    const cachedRecipe = recipeCache.get(cacheKey);
    const uniqueId = `SUB-C-${Math.floor(1e5 + Math.random() * 9e5)}`;
    const timestampString = (/* @__PURE__ */ new Date()).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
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
    if (import_fs.default.existsSync(historyFilePath)) {
      try {
        const wb = XLSX.readFile(historyFilePath);
        const ws = wb.Sheets["History"];
        if (ws) {
          historyCount = XLSX.utils.sheet_to_json(ws).length;
        }
      } catch (e) {
      }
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
  if (localLlmUrl) {
    try {
      const targetModel = process.env.LOCAL_LLM_MODEL || "gemma2";
      console.log(`[Local LLM] Contacting local endpoint: ${localLlmUrl}/v1/chat/completions with model: ${targetModel}`);
      recipeObject = await generateRecipeWithLocalLlm({
        ingredients,
        lang,
        localLlmUrl,
        localLlmModel: targetModel
      });
      isLocalLlm = true;
      console.log(`[Local LLM] Structured recipe successfully received: ${recipeObject.recipeName}`);
      recipeCache.set(cacheKey, recipeObject);
    } catch (llmError) {
      console.warn("Local LLM call failed. Falling back to rule-based local Chef engine:", llmError);
      recipeObject = generateLocalRecipe(ingredients, lang);
      isFallback = true;
    }
  } else if (hasApiKey) {
    try {
      const googleAI = new import_genai.GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build"
          }
        }
      });
      const ingredientsString = ingredients.join(", ");
      const recipeSchema = {
        type: import_genai.Type.OBJECT,
        properties: {
          recipeName: {
            type: import_genai.Type.STRING,
            description: "A gorgeous, traditional, appetizing title of the Indian dish (e.g. 'Paneer Kadai', 'Aloo Gobi Shahi'). Make sure this is in the selected language."
          },
          prepTime: {
            type: import_genai.Type.STRING,
            description: "Estimated preparation time, e.g., '15 mins' or '\u09E7\u09EB \u09AE\u09BF\u09A8\u09BF\u099F'."
          },
          cookTime: {
            type: import_genai.Type.STRING,
            description: "Estimated cooking time, e.g., '25 mins' or '\u09E8\u09EB \u09AE\u09BF\u09A8\u09BF\u099F'."
          },
          servings: {
            type: import_genai.Type.STRING,
            description: "Suggested servings, e.g., '2-3 persons' or '\u09E8-\u09E9 \u099C\u09A8'."
          },
          matchingIngredientsUsed: {
            type: import_genai.Type.ARRAY,
            items: { type: import_genai.Type.STRING },
            description: "The provided ingredients from the user's available list that this recipe successfully uses. Use their specified names."
          },
          additionalIngredientsNeeded: {
            type: import_genai.Type.ARRAY,
            items: { type: import_genai.Type.STRING },
            description: "Essential household elements needed but not in the user's quick-select. Write this in the selected language."
          },
          instructions: {
            type: import_genai.Type.ARRAY,
            items: { type: import_genai.Type.STRING },
            description: "Chronological list of step-by-step preparation and cooking instructions in the selected language."
          },
          chefTips: {
            type: import_genai.Type.ARRAY,
            items: { type: import_genai.Type.STRING },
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
      const systemInstruction = lang === "Bengali" ? "\u0986\u09AA\u09A8\u09BF \u098F\u0995\u099C\u09A8 \u0985\u09A4\u09CD\u09AF\u09A8\u09CD\u09A4 \u0985\u09AD\u09BF\u099C\u09CD\u099E \u0993 \u0986\u09A8\u09CD\u09A4\u09B0\u09BF\u0995 \u09AC\u09BE\u0999\u09BE\u09B2\u09BF \u09AA\u09CD\u09B0\u09A7\u09BE\u09A8 \u09B6\u09C7\u09AB\u0964 \u0986\u09AA\u09A8\u09BF \u0996\u09C1\u09AC \u09B8\u09B9\u099C \u0993 \u09B8\u09C1\u09B8\u09CD\u09AC\u09BE\u09A6\u09C1 \u0989\u09AA\u09BE\u09AF\u09BC\u09C7 \u0998\u09B0\u09C7\u09B0 \u09B8\u09BE\u09A7\u09BE\u09B0\u09A3 \u0989\u09AA\u09BE\u09A6\u09BE\u09A8 \u09A6\u09BF\u09DF\u09C7 \u09AE\u099C\u09BE\u09A6\u09BE\u09B0 \u09AD\u09BE\u09B0\u09A4\u09C0\u09DF \u0993 \u09AC\u09BE\u0999\u09BE\u09B2\u09BF \u09B0\u09BE\u09A8\u09CD\u09A8\u09BE \u09B6\u09C7\u0996\u09BE\u09A4\u09C7 \u09AD\u09BE\u09B2\u09CB\u09AC\u09BE\u09B8\u09C7\u09A8\u0964 \u0986\u09AA\u09A8\u09BE\u09B0 \u09AA\u09C1\u09B0\u09CB \u0989\u09A4\u09CD\u09A4\u09B0 (\u09B0\u09BE\u09A8\u09CD\u09A8\u09BE\u09B0 \u09A8\u09BE\u09AE, \u09AA\u09CD\u09B0\u09B8\u09CD\u09A4\u09C1\u09A4 \u09AA\u09CD\u09B0\u09A3\u09BE\u09B2\u09C0, \u099F\u09BF\u09AA\u09B8 \u098F\u09AC\u0982 \u09AA\u09CD\u09B0\u09AF\u09BC\u09CB\u099C\u09A8\u09C0\u09AF\u09BC \u0989\u09AA\u09BE\u09A6\u09BE\u09A8) \u09B8\u09C1\u09A8\u09CD\u09A6\u09B0 \u0993 \u09B8\u09CD\u09AA\u09B7\u09CD\u099F \u09AC\u09BE\u0982\u09B2\u09BE \u09B9\u09B0\u09AB\u09C7 \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964" : "You are a warm, highly experienced traditional Indian Head Chef. You love teaching others how to cook exquisite, flavor-packed Indian home-cooked meals easily with minimal ingredients. You always provide accurate cooking times, detailed practical steps, and insightful chef secrets/tips. Everything should be in English.";
      console.log(`[Gemini API] Requesting live generation for ingredients: [${ingredientsString}]`);
      const aiResponse = await googleAI.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptText,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: recipeSchema,
          temperature: 0.8
        }
      });
      const jsonText = aiResponse.text?.trim() || "{}";
      recipeObject = JSON.parse(jsonText);
      recipeCache.set(cacheKey, recipeObject);
    } catch (apiError) {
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
    const uniqueId = `SUB-${Math.floor(1e5 + Math.random() * 9e5)}`;
    const timestampString = (/* @__PURE__ */ new Date()).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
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
    let historyCount = 1;
    if (import_fs.default.existsSync(historyFilePath)) {
      try {
        const wb = XLSX.readFile(historyFilePath);
        const ws = wb.Sheets["History"];
        if (ws) {
          historyCount = XLSX.utils.sheet_to_json(ws).length;
        }
      } catch (e) {
      }
    }
    res.json({
      recipe: recipeObject,
      saved: true,
      historyCount,
      isFallback,
      isLocalLlm
    });
  } catch (error) {
    console.error("Recipe route record keeping error:", error);
    res.status(500).json({ error: error.message || "Failed to record recipe submission inside workbook." });
  }
});
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const frontendRoot = import_path.default.resolve(process.cwd(), "..", "frontend");
    const vite = await (0, import_vite.createServer)({
      root: frontendRoot,
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.resolve(process.cwd(), "..", "frontend", "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Helping Hand server running at http://localhost:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
