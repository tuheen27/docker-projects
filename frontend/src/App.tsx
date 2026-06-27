import React, { useState, useEffect, FormEvent, KeyboardEvent } from "react";
import { 
  Utensils, 
  Plus, 
  X, 
  Clock, 
  Users, 
  Sparkles, 
  Check, 
  RotateCcw, 
  FileSpreadsheet, 
  ChevronRight, 
  CloudCheck, 
  AlertCircle, 
  ChefHat, 
  BookOpen,
  CookingPot,
  Scale
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Recipe, Submission, ApiResponse } from "./types";

// Bilingual UI Translation Dictionary
const TRANSLATIONS = {
  English: {
    title: "Helping Hand",
    subtitle: "YOUR AI COOKING COMPANION",
    tagline: "Unlock delectable, nutritious Indian recipes crafted on-the-fly dynamically mapping ingredients from your pantry to culinary wonders.",
    activeRecord: "Saved Ledger",
    downloadExcel: "Download Excel Report",
    stockHeader: "Kitchen Workstation & Food Stock",
    clearSelect: "Clear Selection",
    somethingElse: "Something Else In Stock?",
    somethingElseDesc: "Didn't find your ingredients listed? Key it in manually below to have our chef incorporate it cleanly into your meal options.",
    addTagBtn: "Add Tag",
    addPlaceHolder: "e.g. Cauliflower, Rajma, Mustard leaves, Fish...",
    continuousLogging: "Continuous Ledger Logging active.",
    excelTip: "Every submission will append a record inside",
    s3Active: "Cloud Sync Operational",
    s3Inactive: "S3 credentials not fully supplied in Settings. Saved ledger will be hosted locally with Direct Download capability.",
    chefPad: "Chef's Recipe Pad",
    noActiveRecipe: "No active recipe cooking",
    noActiveRecipeDesc: "Select dynamic ingredients in your Stock list on the left, then click Get Recipe below to draft culinary steps.",
    browsePast: "Browse Past Ledger",
    thinking: "Chef is busy thinking",
    crafting: "Crafting your gourmet Indian experience...",
    suggestedGourmet: "Suggested Gourmet Indian Meal",
    prepDuration: "Prep duration",
    cookTime: "Cooking time",
    serves: "Serves",
    matchedStock: "Matched Stock Used",
    pantryNeeded: "Essential Pantry Additions Needed",
    stepByStep: "Step-by-Step Instructions",
    culinarySecrets: "Chef's Culinary Secrets",
    s3Synced: "Audit Log synchronized to Cloud S3!",
    exploreS3: "Explore S3 Excel Report File",
    pastLedgerHeader: "Cooking Ledger History",
    pastLedgerDesc: "Continuous ledger synchronization. Preserved inside",
    noHistory: "No cooking logs currently mapped inside database ledger. Make a submission to log your first record!",
    downloadWorkbook: "Download Excel Workbook",
    excelStandardTip: "Spreadsheet complies with Office Standard formatting. Contains ID, Date-Time, Ingredients List, suggested meals, times, and cooking tips.",
    getRecipeBtn: "Get Recipe",
    compilingBtn: "Chef is compiling...",
    clearListBtn: "Kitchen workstation wiped clean!",
    addedCustom: "Added custom",
    alreadySelected: "is already in your selection list.",
    toastRecommend: "AI Suggester recommended",
    loadedFromRecords: "Loaded from records",
    workplaceLabel: "Workplace Stock List",
    searchHint: "Select pre-populated pantry items or type in custom entries above.",
    itemsSelected: "selected",
    and: "and"
  },
  Bengali: {
    title: "হেল্পিং হ্যান্ড",
    subtitle: "আপনার এআই কুকিং অ্যাসিস্ট্যান্ট",
    tagline: "আপনার রান্নাঘরে থাকা উপাদানগুলোর সাথে মিলিয়ে জাদুকরী ও সুস্বাদু ভারতীয় ও বাঙালি রান্নার এআই রেসিপি সাথে সাথে বাংলা হরফে পেয়ে যান।",
    activeRecord: "সংরক্ষিত খতিয়ান",
    downloadExcel: "এক্সেল রিপোর্ট ডাউনলোড",
    stockHeader: "রান্নাঘর ওয়ার্কস্টেশন ও স্টক উপাদান",
    clearSelect: "নির্বাচন মুছুন",
    somethingElse: "স্টকে কি অন্য কিছু আছে?",
    somethingElseDesc: "তালিকায় আপনার কাঙ্ক্ষিত উপাদানটি পাননি? নিচে টাইপ করে যুক্ত করুন যাতে আমাদের শেফ আপনার রান্নার তালিকায় অংশ করে নিতে পারে।",
    addTagBtn: "যোগ করুন",
    addPlaceHolder: "যেমন: ফুলকপি, রাজমা, সর্ষে শাক, মাছ...",
    continuousLogging: "ক্রমাগত লেজার লগিং সক্রিয় রয়েছে।",
    excelTip: "প্রতিটি রান্নার আবেদন যুক্ত হবে এই ফাইলের ভেতর:",
    s3Active: "ক্লাউড সিঙ্ক সক্রিয়",
    s3Inactive: "সেটিংসে S3 ক্রেডেনশিয়াল নেই। সংরক্ষিত রেকর্ড ডিভাইসে ডাউনলোড করতে পারবেন।",
    downloadWorkbook: "এক্সেল ওয়ার্কবুক ডাউনলোড",
    excelStandardTip: "স্প্রেডশিটটি অফিস স্ট্যান্ডার্ড ফরম্যাটে তৈরি। এতে আইডি, রান্নার সময়, উপাদান, প্রকার ও টিপস পাবেন।",
    getRecipeBtn: "রেসিপি খুঁজুন 🍽️",
    compilingBtn: "শেফ মগ্ন আছেন...",
    clearListBtn: "রান্নাঘর ওয়ার্কস্টেশন পরিষ্কার করা হয়েছে!",
    addedCustom: "সফলভাবে যোগ করা হয়েছে",
    alreadySelected: "ইতিমধ্যেই আপনার নির্বাচন তালিকায় রয়েছে।",
    toastRecommend: "এআই শেফ রেসিপি নির্দেশ করেছেন",
    loadedFromRecords: "অতীতের রেকর্ড থেকে লোড করা হয়েছে",
    workplaceLabel: "নির্বাচিত উপাদান তালিকা",
    searchHint: "উপরের ক্যাটাগরি থেকে উপাদান নির্বাচন করুন বা টাইপ করে উপাদান যোগ করুন।",
    itemsSelected: "টি নির্বাচিত",
    and: "এবং"
  }
};

// Richly Expanded Suggested UI Categories with Indian Ingredients in Bilingual Format
const INGREDIENT_CATEGORIES = [
  {
    name: "Vegetables & Herbs",
    nameBengali: "সবজি ও ভেষজ",
    icon: "🥬",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
    items: [
      { id: "Onion", label: "Onion (পেঁয়াজ)" },
      { id: "Tomato", label: "Tomato (টমেটো)" },
      { id: "Potato", label: "Potato (আলু)" },
      { id: "Garlic", label: "Garlic (রসুন)" },
      { id: "Ginger", label: "Ginger (আদা)" },
      { id: "Green Chillies", label: "Green Chillies (কাঁচা লঙ্কা)" },
      { id: "Coriander", label: "Coriander (ধনেপাতা)" },
      { id: "Capsicum", label: "Capsicum (ক্যাপসিকাম)" },
      { id: "Cauliflower", label: "Cauliflower (ফুলকপি)" },
      { id: "Green Peas", label: "Green Peas (কড়াইশুঁটি)" },
      { id: "Spinach", label: "Spinach (পালং শাক)" },
      { id: "Lemon", label: "Lemon (লেবু)" },
      { id: "Mint", label: "Mint (পুদিনা পাতা)" },
      { id: "Bhindi (Okra)", label: "Okra (ঢেঁড়স)" }
    ]
  },
  {
    name: "Dairy & Proteins",
    nameBengali: "দুগ্ধজাত ও প্রোটিন",
    icon: "🍳",
    color: "bg-blue-50 text-blue-700 border-blue-200",
    items: [
      { id: "Paneer", label: "Paneer (পনির)" },
      { id: "Chicken", label: "Chicken (চিকেন)" },
      { id: "Eggs", label: "Eggs (ডিম)" },
      { id: "Curd (Dahi)", label: "Curd (দই)" },
      { id: "Milk", label: "Milk (দুধ)" },
      { id: "Mutton", label: "Mutton (মাটন)" },
      { id: "Fish", label: "Fish (মাছ)" },
      { id: "Butter", label: "Butter (মাখন)" },
      { id: "Cream", label: "Cream (ক্রিম)" }
    ]
  },
  {
    name: "Lentils, Beans & Grains",
    nameBengali: "ডাল, শস্য ও দানা",
    icon: "🌾",
    color: "bg-amber-50 text-amber-700 border-amber-200",
    items: [
      { id: "Rice", label: "Rice (চাল/ভাত)" },
      { id: "Atta (Wheat Flour)", label: "Atta / Wheat (আটা)" },
      { id: "Dal (Toor)", label: "Toor Dal (অড়হর ডাল)" },
      { id: "Dal (Moong)", label: "Moong Dal (মুগ ডাল)" },
      { id: "Dal (Masoor)", label: "Masoor Dal (মসুর ডাল)" },
      { id: "Chole (Chickpeas)", label: "Chole (ছোলা)" },
      { id: "Rajma (Kidney Beans)", label: "Rajma (রাজমা)" },
      { id: "Maida (All-purpose Flour)", label: "Maida (ময়দা)" },
      { id: "Suji (Semolina)", label: "Suji (সুজি)" },
      { id: "Besan (Gram Flour)", label: "Besan (বেসন)" }
    ]
  },
  {
    name: "Pantry Spices & Oils",
    nameBengali: "মসলা ও তেল",
    icon: "🫙",
    color: "bg-rose-50 text-rose-700 border-rose-200",
    items: [
      { id: "Mustard Oil", label: "Mustard Oil (সর্ষের তেল)" },
      { id: "Ghee", label: "Ghee (ঘি)" },
      { id: "Turmeric (Haldi)", label: "Turmeric (হলুদ)" },
      { id: "Garam Masala", label: "Garam Masala (গরম মশলা)" },
      { id: "Cumin (Jeera)", label: "Cumin / Jeera (জিরে)" },
      { id: "Mustard Seeds", label: "Mustard Seeds (সর্ষে দানা)" },
      { id: "Red Chilli Powder", label: "Red Chilli (লঙ্কা গুঁড়ো)" },
      { id: "Coriander Powder", label: "Coriander Powder (ধনে গুঁড়ো)" },
      { id: "Cardamom (Elaichi)", label: "Cardamom (এলাচ)" },
      { id: "Cinnamon (Dalchini)", label: "Cinnamon (দারুচিনি)" },
      { id: "Cloves (Laung)", label: "Cloves (লবঙ্গ)" },
      { id: "Hing (Asafoetida)", label: "Hing (হিং)" }
    ]
  }
];

export default function App() {
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
  const [customIngredient, setCustomIngredient] = useState<string>("");
  const [customList, setCustomList] = useState<string[]>([]);
  
  // Two language support State
  const [language, setLanguage] = useState<"English" | "Bengali">("English");

  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [isCached, setIsCached] = useState(false);
  const [isFallback, setIsFallback] = useState(false);
  const [isLocalLlm, setIsLocalLlm] = useState(false);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);

  // History state
  const [history, setHistory] = useState<Submission[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<Submission | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  // Chef phrases for interactive cooking feel during generation (Bilingual adaptation)
  const chefPhrasesEnglish = [
    "Arranging spice boxes and heating up the griddle...",
    "Consulting age-old culinary manuscripts for the finest combinations...",
    "Measuring out the turmeric and crushing some fresh ginger-garlic...",
    "Simmering tomatoes to extract that deep rich Indian aroma...",
    "Preparing the charcoal oven simulation in our AI matrix...",
    "Almost ready! Preparing the double-tadka finish..."
  ];

  const chefPhrasesBengali = [
    "মশলার কৌটো গোছানো হচ্ছে এবং তাওয়া গরম করা হচ্ছে...",
    "সেরা স্বাদের জন্য পুরোনো রান্নার খাতা থেকে পরামর্শ নেওয়া হচ্ছে...",
    "হলুদ মেপে নেওয়া হচ্ছে এবং আদা-রসুন থেঁতো করা হচ্ছে...",
    "টমেটো কষানো হচ্ছে সুগন্ধি গ্রেভি তৈরির জন্য...",
    "আমাদের এআই ম্যাট্রিক্সে তন্দুরের আঁচ জ্বালানো হচ্ছে...",
    "সব তৈরি! এবার শেষ চমৎকার ফোড়ন দেওয়ার প্রস্তুতি..."
  ];

  const t = TRANSLATIONS[language];

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    if (loading) {
      let counter = 0;
      const phrases = language === "Bengali" ? chefPhrasesBengali : chefPhrasesEnglish;
      setLoadingMessage(phrases[0]);
      const interval = setInterval(() => {
        counter = (counter + 1) % phrases.length;
        setLoadingMessage(phrases[counter]);
      }, 3500);
      return () => clearInterval(interval);
    }
  }, [loading, language]);

  const fetchHistory = async () => {
    try {
      const res = await fetch("/api/history");
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history || []);
      }
    } catch (err) {
      console.error("Error loading historical cooking ledger:", err);
    }
  };

  const showToastMsg = (msg: string, type: "success" | "error" | "info" = "info") => {
    setToast({ message: msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Toggle pre-populated chips
  const toggleIngredient = (ingredient: string) => {
    if (selectedIngredients.includes(ingredient)) {
      setSelectedIngredients(selectedIngredients.filter(i => i !== ingredient));
    } else {
      setSelectedIngredients([...selectedIngredients, ingredient]);
    }
  };

  // Handle adding custom items
  const handleAddCustom = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const formatted = customIngredient.trim();
    if (!formatted) return;

    const capitalized = formatted.charAt(0).toUpperCase() + formatted.slice(1);
    if (selectedIngredients.includes(capitalized) || customList.includes(capitalized)) {
      showToastMsg(`"${capitalized}" is already in your selection list.`, "info");
      setCustomIngredient("");
      return;
    }

    setCustomList([...customList, capitalized]);
    setSelectedIngredients([...selectedIngredients, capitalized]);
    setCustomIngredient("");
    showToastMsg(`Added custom "${capitalized}"`, "success");
  };

  const removeCustomIngredient = (name: string) => {
    setCustomList(customList.filter(i => i !== name));
    setSelectedIngredients(selectedIngredients.filter(i => i !== name));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddCustom();
    }
  };

  const clearSelection = () => {
    setSelectedIngredients([]);
    setCustomList([]);
    setRecipe(null);
    setIsCached(false);
    setIsFallback(false);
    setIsLocalLlm(false);
    setCompletedSteps([]);
    showToastMsg("Kitchen workstation wiped clean!", "info");
  };

  const submitRecipeRequest = async () => {
    if (selectedIngredients.length === 0) {
      showToastMsg(
        language === "Bengali"
          ? "শুরু করার জন্য অন্তত একটি উপলব্ধ উপাদান নির্বাচন করুন।"
          : "Please provide at least one available ingredient to begin.",
        "error"
      );
      return;
    }

    setLoading(true);
    setRecipe(null);
    setIsCached(false);
    setIsFallback(false);
    setIsLocalLlm(false);
    setCompletedSteps([]);

    try {
      const res = await fetch("/api/recipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          ingredients: selectedIngredients,
          language
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server responded with ${res.status}`);
      }

      const data: ApiResponse = await res.json();
      setRecipe(data.recipe);
      setIsCached(!!data.cached);
      setIsFallback(!!data.isFallback);
      setIsLocalLlm(!!data.isLocalLlm);
      showToastMsg(
        language === "Bengali"
          ? `🎉 এআই শেফ সুপারিশ করেছেন: "${data.recipe.recipeName}"!`
          : `🎉 AI Suggester recommended: "${data.recipe.recipeName}"!`,
        "success"
      );
      fetchHistory(); // Sync history log
    } catch (err: any) {
      console.error(err);
      showToastMsg(
        language === "Bengali"
          ? "রেসিপি তৈরি করতে ব্যর্থ হয়েছে। অনুগ্রহ করে আপনার সেটিংস কনফিগারেশন চেক করুন।"
          : err.message || "Failed to generate recipe. Please review your settings configuration.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleStepToggle = (index: number) => {
    if (completedSteps.includes(index)) {
      setCompletedSteps(completedSteps.filter(s => s !== index));
    } else {
      setCompletedSteps([...completedSteps, index]);
    }
  };

  const downloadHistoryExcel = () => {
    window.open("/api/history/download", "_blank");
    showToastMsg("Downloading your consolidated cooking history ledger...", "success");
  };

  const viewHistoryItem = (item: Submission) => {
    // Fabricate a Recipe object from the history log record
    const r: Recipe = {
      recipeName: item.recipeName,
      prepTime: item.prepTime,
      cookTime: item.cookTime,
      servings: "2-3 servings",
      matchingIngredientsUsed: item.ingredients,
      additionalIngredientsNeeded: ["Oil/Ghee", "Salt", "Basic Spices", "Water"],
      instructions: [
        "Refer to previous generation parameters.",
        "Take essential matches as reference.",
        `Note from Chef: ${item.chefTip}`
      ],
      chefTips: [item.chefTip]
    };
    
    setRecipe(r);
    setCompletedSteps([]);
    setShowHistory(false);
    showToastMsg(`Loaded "${item.recipeName}" from records`, "success");
  };

  const totalSelectedCount = selectedIngredients.length;

  return (
    <div className="min-h-screen bg-[#FCF9F4] text-[#2C1810] font-sans antialiased pb-24 relative overflow-x-hidden">
      
      {/* Background radial atmosphere */}
      <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-gradient-to-l from-amber-500/5 to-transparent pointer-events-none z-0"></div>
      <div className="absolute bottom-[10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-gradient-to-r from-emerald-500/5 to-transparent pointer-events-none z-0"></div>

      {/* Floating Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -40, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: -40, x: "-50%" }}
            className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 px-6 py-3.5 rounded-2xl shadow-xl flex items-center gap-3 border text-sm font-medium ${
              toast.type === "success" 
                ? "bg-emerald-50 border-emerald-200 text-emerald-800 shadow-emerald-100/50" 
                : toast.type === "error"
                ? "bg-red-50 border-red-200 text-red-800 shadow-red-100/50"
                : "bg-amber-50 border-amber-200 text-amber-800 shadow-amber-100/50"
            }`}
          >
            <div className={`w-2 h-2 rounded-full ${
              toast.type === "success" ? "bg-emerald-500" : toast.type === "error" ? "bg-red-500" : "bg-amber-500"
            }`} />
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modern High-End Cook Header */}
      <header className="relative bg-gradient-to-br from-[#3C1B13] via-[#4A251B] to-[#28110B] text-white border-b border-[#24100A] overflow-hidden">
        {/* Subtle mosaic/organic vector grids */}
        <div className="absolute inset-0 opacity-5 mix-blend-overlay bg-repeat bg-[size:16px_16px] bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.8)_0%,transparent_70%)]"></div>
        
        <div className="max-w-6xl mx-auto px-6 py-9 relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="p-3.5 bg-gradient-to-br from-[#FF884D] to-[#E65C1A] rounded-2xl shadow-2xl flex items-center justify-center border border-[#FF9E6E]/30 transform hover:scale-105 transition-transform duration-350">
              <CookingPot className="w-8 h-8 text-white stroke-[1.75]" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-serif font-semibold text-2xl tracking-tight text-amber-50/95 sm:text-3xl">
                  {t.title}
                </h1>
                <span className="text-[10px] uppercase font-bold tracking-widest bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/25">
                  AI Active
                </span>
              </div>
              <p className="text-amber-100/70 text-sm mt-1 max-w-lg leading-relaxed">
                {t.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 flex-wrap">
            {/* Language Selection Toggle */}
            <div className="flex items-center rounded-xl bg-white/5 border border-white/10 p-0.5 self-stretch">
              <button
                type="button"
                onClick={() => setLanguage("English")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition duration-150 cursor-pointer ${
                  language === "English" 
                    ? "bg-amber-500 text-[#28110B] shadow-md font-bold" 
                    : "text-amber-100/70 hover:text-white"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage("Bengali")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition duration-150 cursor-pointer ${
                  language === "Bengali" 
                    ? "bg-amber-500 text-[#28110B] shadow-md font-bold" 
                    : "text-amber-100/70 hover:text-white"
                }`}
              >
                বাংলা
              </button>
            </div>

            <button
              onClick={() => setShowHistory(!showHistory)}
              className="px-4 py-2.5 bg-white/5 hover:bg-white/10 active:bg-white/15 border border-white/10 rounded-xl transition duration-200 text-xs font-semibold tracking-wide text-amber-100/90 flex items-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-amber-300 stroke-[2]" />
              {t.activeRecord} ({history.length})
            </button>

            {history.length > 0 && (
              <button
                onClick={downloadHistoryExcel}
                className="px-4 py-2.5 bg-emerald-600/90 hover:bg-emerald-600 border border-emerald-500/20 rounded-xl transition duration-200 text-xs font-semibold tracking-wide text-white flex items-center gap-2 cursor-pointer shadow-lg shadow-emerald-950/20"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-100" />
                {t.downloadExcel}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container Workspace */}
      <main className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">
        
        {/* LEFT COLUMN: Ingredients Picker (lg:col-span-8 or 7) */}
        <section className="lg:col-span-7 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-1.5 h-6 rounded bg-[#E65C1A]"></span>
              <h2 className="font-serif text-lg font-medium text-[#402318]">
                {t.stockHeader}
              </h2>
            </div>
            
            {totalSelectedCount > 0 && (
              <button
                onClick={clearSelection}
                className="text-xs text-[#E65C1A] hover:bg-[#E65C1A]/5 px-3 py-1.5 rounded-lg border border-[#E65C1A]/10 transition font-medium flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.clearSelect}
              </button>
            )}
          </div>

          {/* Quick Choice Categories */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {INGREDIENT_CATEGORIES.map((cat) => {
              const displayCategoryName = language === "Bengali" ? cat.nameBengali : cat.name;
              const catSelectedCount = selectedIngredients.filter(i => cat.items.some(item => item.id === i)).length;
              return (
                <div 
                  key={cat.name} 
                  className="bg-white rounded-2xl p-5 border border-amber-900/5 hover:shadow-lg hover:shadow-[#2C1810]/5 transition duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between border-b border-amber-100/40 pb-3 mb-4">
                      <div className="flex items-center gap-2.5">
                        <span className="text-xl">{cat.icon}</span>
                        <h3 className="font-serif font-medium text-[15px] text-[#402318]">{displayCategoryName}</h3>
                      </div>
                      {catSelectedCount > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          {catSelectedCount} {t.itemsSelected}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {cat.items.map((item) => {
                        const isSelected = selectedIngredients.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            onClick={() => toggleIngredient(item.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                              isSelected 
                                ? "bg-amber-600/90 border-amber-700 text-white font-semibold shadow-sm scale-[1.02]" 
                                : "bg-white border-amber-900/10 hover:border-amber-600/30 text-[#5C4D46] hover:bg-[#FCF9F4]"
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? "bg-white" : "bg-transparent border border-[#5C4D46]/40"}`} />
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Custom Input Tag Section */}
          <div className="bg-white rounded-2xl p-6 border border-amber-900/5">
            <div className="flex items-center gap-2.5 mb-2.5">
              <span className="text-xl">✏️</span>
              <h3 className="font-serif font-medium text-[15px] text-[#402318]">{t.somethingElse}</h3>
            </div>
            
            <p className="text-xs text-[#5C4D46]/70 mb-4 leading-relaxed">
              {t.somethingElseDesc}
            </p>

            <form onSubmit={handleAddCustom} className="flex gap-2.5">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={customIngredient}
                  onChange={(e) => setCustomIngredient(e.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder={t.addPlaceHolder}
                  className="w-full px-4 py-3 rounded-xl border border-amber-900/10 bg-[#FCF9F4] text-sm text-[#2C1810] focus:outline-none focus:border-amber-600 transition"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-3 bg-[#E65C1A] hover:bg-[#C24810] active:scale-95 text-white rounded-xl text-sm font-semibold tracking-wide transition flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                {t.addTagBtn}
              </button>
            </form>

            {customList.length > 0 && (
              <div className="mt-4 pt-4 border-t border-amber-100/40">
                <div className="text-[10px] uppercase font-bold tracking-wider text-[#5C4D46]/70 mb-2">
                  {language === "Bengali" ? "অতিরিক্ত নির্বাচিত উপাদানসমূহ" : "Custom Stocked Ingredients"}
                </div>
                <div className="flex flex-wrap gap-2">
                  <AnimatePresence>
                    {customList.map((tag) => (
                      <motion.span
                        key={tag}
                        initial={{ scale: 0.82, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.82, opacity: 0 }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200/60 rounded-full text-xs text-emerald-800 font-medium"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => removeCustomIngredient(tag)}
                          className="w-4 h-4 rounded-full bg-emerald-200/50 hover:bg-emerald-200 text-emerald-900 flex items-center justify-center font-bold text-[9px] cursor-pointer transition border-none"
                        >
                          ✕
                        </button>
                      </motion.span>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )}
          </div>

          {/* System status Card */}
          <div className="p-4 bg-amber-50/50 border border-amber-100 text-[13px] text-[#5C4D46] rounded-2xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 stroke-[1.75] shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <span className="font-semibold text-[#402318]">{t.continuousLogging}</span> {t.excelTip} <code className="bg-amber-100/60 px-1 py-0.5 rounded font-mono text-xs">cooking_history.xlsx</code>.
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Recipe Assistant Response / Loading (lg:col-span-5 or 4) */}
        <section className="lg:col-span-5 flex flex-col gap-6">
          <div className="flex items-center gap-3 justify-between">
            <div className="flex items-center gap-3">
              <span className="w-1.5 h-6 rounded bg-emerald-600"></span>
              <h2 className="font-serif text-lg font-medium text-[#402318]">
                {t.chefPad}
              </h2>
            </div>
          </div>

          <div className="relative min-h-[400px] flex flex-col">
            <AnimatePresence mode="wait">
              {/* ─ STATE A: Empty State ─ */}
              {!loading && !recipe && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-white rounded-3xl p-8 border border-neutral-100 flex-1 flex flex-col items-center justify-center text-center py-16"
                >
                  <div className="w-16 h-16 bg-[#FCF9F4] rounded-full flex items-center justify-center mb-5 border border-amber-150-mix border-amber-100">
                    <ChefHat className="w-8 h-8 text-[#E65C1A] stroke-[1.25]" />
                  </div>
                  <h3 className="font-serif text-[17px] font-medium text-[#402318] mb-2">{t.noActiveRecipe}</h3>
                  <p className="text-xs text-[#5C4D46]/70 max-w-[280px] leading-relaxed mb-6">
                    {t.noActiveRecipeDesc}
                  </p>
                  
                  {history.length > 0 && (
                    <button
                      onClick={() => setShowHistory(true)}
                      className="text-xs bg-[#402318] hover:bg-[#28120B] text-amber-50 px-4 py-2.5 rounded-xl transition duration-200 font-medium tracking-wide flex items-center gap-2 cursor-pointer"
                    >
                      {t.browsePast}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </motion.div>
              )}

              {/* ─ STATE B: Loading State ─ */}
              {loading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-white rounded-3xl p-8 border border-neutral-100 flex-1 flex flex-col items-center justify-center text-center py-16"
                >
                  <div className="relative w-16 h-16 mb-8 flex items-center justify-center">
                    <div className="absolute inset-0 border-4 border-[#FF884D]/20 border-t-[#E65C1A] rounded-full animate-spin"></div>
                    <CookingPot className="w-6 h-6 text-[#E65C1A] stroke-[1.5]" />
                  </div>
                  
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#E65C1A] animate-pulse">{t.thinking}</span>
                    <h3 className="font-serif text-[16px] font-medium text-[#402318] max-w-xs mx-auto px-4">
                      {t.crafting}
                    </h3>
                  </div>

                  <p className="text-[12px] text-[#5C4D46]/75 italic mt-6 max-w-[260px] leading-relaxed bg-[#FCF9F4] py-3.5 px-4 rounded-xl border border-amber-50 border-amber-100/40">
                    "{loadingMessage}"
                  </p>
                </motion.div>
              )}

              {/* ─ STATE C: Recipe Loaded State ─ */}
              {!loading && recipe && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-white rounded-3xl border border-neutral-100 flex-1 flex flex-col overflow-hidden shadow-sm"
                >
                  {/* Decorative Banner */}
                  <div className="bg-gradient-to-r from-emerald-700 to-emerald-800 px-6 py-5.5 text-white relative">
                    <div className="flex flex-wrap items-center gap-2 mb-2.5 justify-between">
                      <div className="flex items-center gap-1.5">
                        <Utensils className="w-4 h-4 text-emerald-300 stroke-[2.25]" />
                        <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-200">{t.suggestedGourmet}</span>
                      </div>
                      
                      <div className="flex gap-1.5">
                        {isCached && (
                          <span className="px-2 py-0.5 bg-white/10 backdrop-blur border border-white/20 text-white rounded-md text-[9px] font-bold font-mono tracking-wider uppercase">
                            ⚡ {language === "Bengali" ? "মেমরাইজড ক্যাশ" : "Cached Server Side"}
                          </span>
                        )}

                        {isLocalLlm && (
                          <span className="px-2 py-0.5 bg-blue-500/30 border border-blue-400 text-blue-200 rounded-md text-[9px] font-bold font-mono tracking-wider uppercase">
                            🤖 {language === "Bengali" ? "লোকাল এলএলএম" : "Local LLM"}
                          </span>
                        )}

                        {isFallback && (
                          <span className="px-2 py-0.5 bg-amber-500/25 border border-amber-400 text-amber-200 rounded-md text-[9px] font-bold font-mono tracking-wider uppercase animate-pulse">
                            🔌 {language === "Bengali" ? "হ্যান্ড ক্রাফটেড রেসিপি" : "Homestyle Fallback Local"}
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="font-serif font-semibold text-lg sm:text-xl leading-tight text-white tracking-tight">
                      {recipe.recipeName}
                    </h3>
                  </div>

                  {/* Timing stats bar */}
                  <div className="grid grid-cols-3 gap-1 px-6 py-3.5 bg-neutral-50/80 border-b border-neutral-100/70 text-center">
                    <div>
                      <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#402318]">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        {recipe.prepTime}
                      </div>
                      <span className="text-[9px] uppercase tracking-wider text-neutral-400 font-semibold">{t.prepDuration}</span>
                    </div>
                    <div className="border-x border-neutral-300/30">
                      <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#402318]">
                        <CookingPot className="w-3.5 h-3.5 text-amber-600" />
                        {recipe.cookTime}
                      </div>
                      <span className="text-[9px] uppercase tracking-wider text-neutral-400 font-semibold">{t.cookTime}</span>
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#402318]">
                        <Users className="w-3.5 h-3.5 text-amber-600" />
                        {recipe.servings}
                      </div>
                      <span className="text-[9px] uppercase tracking-wider text-neutral-400 font-semibold">{t.serves}</span>
                    </div>
                  </div>

                  {/* Body Scroller */}
                  <div className="p-6 space-y-6 max-h-[580px] overflow-y-auto">
                    
                    {/* Ingredients detail */}
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#402318] mb-3">
                        <Scale className="w-4 h-4 text-emerald-600" />
                        {t.matchedStock}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {recipe.matchingIngredientsUsed.map((ing) => (
                          <span key={ing} className="px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-lg text-xs font-medium border border-emerald-100/50">
                            {ing}
                          </span>
                        ))}
                      </div>

                      {recipe.additionalIngredientsNeeded.length > 0 && (
                        <div className="mt-4">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-2">{t.pantryNeeded}</div>
                          <div className="flex flex-wrap gap-1.5">
                            {recipe.additionalIngredientsNeeded.map((ing) => (
                              <span key={ing} className="px-2 py-0.5 bg-neutral-100 text-neutral-700 rounded text-xs font-sans">
                                + {ing}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Checkable Instructions */}
                    <div className="border-t border-neutral-150-mix border-neutral-100 pt-5">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#402318] mb-3">
                        <Check className="w-4 h-4 text-emerald-600" />
                        {t.stepByStep}
                      </div>

                      <div className="space-y-4">
                        {recipe.instructions.map((step, idx) => {
                          const isDone = completedSteps.includes(idx);
                          return (
                            <div 
                              key={idx}
                              onClick={() => handleStepToggle(idx)} 
                              className={`flex gap-3 p-3 rounded-xl border transition cursor-pointer select-none ${
                                isDone 
                                  ? "bg-neutral-50/50 border-neutral-200/50 opacity-60" 
                                  : "bg-white border-neutral-100/80 hover:border-amber-600/20 shadow-sm"
                              }`}
                            >
                              <div className="mt-0.5">
                                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                                  isDone 
                                    ? "bg-emerald-600 text-white" 
                                    : "bg-amber-100 text-[#402318]"
                                }`}>
                                  {isDone ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : idx + 1}
                                </div>
                              </div>
                              <p className={`text-xs sm:text-sm leading-relaxed ${isDone ? "line-through text-neutral-400" : "text-[#2C1810]"}`}>
                                {step}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Chef secrets / tips */}
                    {recipe.chefTips.length > 0 && (
                      <div className="bg-amber-50/70 border border-amber-100 rounded-2xl p-4.5 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#402318]">
                          <Sparkles className="w-4 h-4 text-amber-600 animate-pulse" />
                          {t.culinarySecrets}
                        </div>
                        <ul className="space-y-1.5 text-xs text-[#5C4D46]">
                          {recipe.chefTips.map((tip, idx) => (
                            <li key={idx} className="flex gap-2 leading-relaxed">
                              <span className="text-[#E65C1A] shrink-0 font-bold">&#8250;</span>
                              <span>{tip}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}


                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

      </main>

      {/* FIXED BOTTOM BAR SUMMARY CONTROLS */}
      <footer className="fixed bottom-0 left-0 right-0 bg-white border-t border-amber-900/10 py-4.5 px-6 z-40 shadow-[0_-4px_24px_rgba(44,24,16,0.06)] backdrop-blur-md bg-white/95 text-left">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex-1 min-w-0 pr-4">
            <div className="text-[10px] uppercase font-bold tracking-wider text-amber-800">{t.workplaceLabel}</div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-lg font-bold text-[#E65C1A] text-xl min-w-[24px]">
                {totalSelectedCount}
              </span>
              <div className="truncate text-xs text-[#5C4D46]/80 flex flex-wrap gap-1.5 max-h-[22px] overflow-hidden">
                {totalSelectedCount === 0 ? (
                  <span className="italic text-neutral-400">{t.searchHint}</span>
                ) : (
                  selectedIngredients.join(", ")
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3.5 shrink-0 w-full sm:w-auto">
            <button
              onClick={submitRecipeRequest}
              disabled={loading || totalSelectedCount === 0}
              className="flex-1 sm:flex-none uppercase font-semibold text-xs tracking-wider px-8 py-4 bg-gradient-to-r from-[#E65C1A] to-[#C24810] hover:transform hover:translate-y-[-1px] disabled:from-neutral-300 disabled:to-neutral-400 disabled:transform-none disabled:cursor-not-allowed text-white shadow-md shadow-orange-950/25 rounded-2xl transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer"
            >
              <ChefHat className="w-4 h-4 stroke-[2]" />
              {loading ? t.compilingBtn : t.getRecipeBtn}
            </button>
          </div>
        </div>
      </footer>

      {/* SIDE HISTORY LOGS OVERLAY */}
      <AnimatePresence>
        {showHistory && (
          <div className="fixed inset-0 z-50 overflow-hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistory(false)}
              className="absolute inset-0 bg-[#3C1B13]"
            ></motion.div>

            {/* Panel */}
            <div className="absolute inset-y-0 right-0 max-w-full pl-10 flex">
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 220 }}
                className="w-screen max-w-md bg-[#FCF9F4] shadow-2xl relative flex flex-col"
              >
                {/* Header */}
                <div className="p-6 bg-[#2C1810] text-amber-50">
                  <div className="flex items-center justify-between text-left">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="w-5 h-5 text-amber-300" />
                      <h3 className="font-serif font-semibold text-lg">{t.pastLedgerHeader}</h3>
                    </div>
                    <button
                      onClick={() => setShowHistory(false)}
                      className="p-1 px-2.5 rounded bg-white/10 hover:bg-white/20 text-white font-bold border-none cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                  <p className="text-xs text-amber-200/60 mt-1 text-left">
                    {t.pastLedgerDesc} <code className="bg-[#1C0D08] px-1 py-0.5 rounded text-[11px] font-mono text-amber-100">cooking_history.xlsx</code>.
                  </p>
                </div>

                {/* Body List */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {history.length === 0 ? (
                    <div className="text-center py-16 text-neutral-400 text-xs text-left">
                      {t.noHistory}
                    </div>
                  ) : (
                    history.map((item, idx) => (
                      <div
                        key={item.id}
                        onClick={() => viewHistoryItem(item)}
                        className="bg-white rounded-xl p-4.5 border border-amber-900/5 hover:border-amber-600/30 cursor-pointer shadow-sm hover:shadow transition duration-200 text-left"
                      >
                        <div className="flex items-center justify-between text-[10px] text-neutral-400 font-bold uppercase mb-1.5">
                          <span>{item.id}</span>
                          <span>{item.timestamp}</span>
                        </div>
                        <h4 className="font-serif font-medium text-sm text-[#2C1810] mb-2">{item.recipeName}</h4>
                        
                        <div className="mb-3 flex flex-wrap gap-1">
                          {item.ingredients.slice(0, 4).map((ing, i) => (
                            <span key={i} className="text-[10px] bg-neutral-100 text-neutral-600 px-1.5 py-0.5 rounded font-sans">
                              {ing}
                            </span>
                          ))}
                          {item.ingredients.length > 4 && (
                            <span className="text-[10px] bg-[#E65C1A]/10 text-[#E65C1A] px-1.5 py-0.5 rounded font-bold font-sans">
                              +{item.ingredients.length - 4}
                            </span>
                          )}
                        </div>

                        <div className="text-xs italic text-[#5C4D46]/80 flex items-start gap-1 pr-1 bg-[#FCF9F4] p-2.5 rounded-lg border border-amber-50">
                          <span className="text-[#E65C1A]">💡</span>
                          <span className="truncate">{item.chefTip}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Footer Controls */}
                {history.length > 0 && (
                  <div className="p-6 border-t border-amber-900/10 bg-white space-y-3">
                    <button
                      onClick={downloadHistoryExcel}
                      className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold tracking-wider uppercase transition duration-200 flex items-center justify-center gap-2 cursor-pointer shadow"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      {t.downloadWorkbook}
                    </button>
                    <p className="text-[10px] text-[#5C4D46]/80 text-center leading-normal">
                      {t.excelStandardTip}
                    </p>
                  </div>
                )}

              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
