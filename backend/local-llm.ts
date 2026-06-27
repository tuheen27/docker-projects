export type SupportedLanguage = "English" | "Bengali";

export type RecipeDraft = {
  recipeName?: string;
  prepTime?: string;
  cookTime?: string;
  servings?: string;
  matchingIngredientsUsed?: string[];
  additionalIngredientsNeeded?: string[];
  instructions?: string[];
  chefTips?: string[];
  isLocalLlm?: boolean;
};

function buildSystemInstruction(lang: SupportedLanguage) {
  return lang === "Bengali"
    ? "আপনি একজন অত্যন্ত অভিজ্ঞ ও আন্তরিক বাঙালি প্রধান শেফ। আপনি খুব সহজ ও সুস্বাদু উপায়ে ঘরের সাধারণ উপাদান দিয়ে মজাদার ভারতীয় ও বাঙালি রান্না শেখাতে ভালোবাসেন। আপনার পুরো উত্তর সুন্দর ও স্পষ্ট বাংলায় এবং নিষ্কলুষ JSON হরফে হতে হবে।"
    : "You are a warm, highly experienced traditional Indian Head Chef. You love teaching others how to cook exquisite, flavor-packed Indian home-cooked meals easily with minimal ingredients. You always respond with clean valid JSON text only conforming to the requested schema.";
}

function buildPrompt(ingredients: string[], lang: SupportedLanguage) {
  return `Suggest an authentic, appealing, and delicious Indian recipe utilizing some or all of these available ingredients: ${ingredients.join(", ")}. Keep in mind typical Indian home cooking and provide a perfect, mouth-watering dish. Your response MUST be valid JSON matching this exact schema:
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
}

function cleanJsonContent(content: string) {
  let cleanedJson = content.trim();

  if (cleanedJson.startsWith("```")) {
    cleanedJson = cleanedJson.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
  }

  return cleanedJson;
}

export async function generateRecipeWithLocalLlm(params: {
  ingredients: string[];
  lang: SupportedLanguage;
  localLlmUrl: string;
  localLlmModel: string;
}): Promise<RecipeDraft> {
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