export interface Recipe {
  recipeName: string;
  prepTime: string;
  cookTime: string;
  servings: string;
  matchingIngredientsUsed: string[];
  additionalIngredientsNeeded: string[];
  instructions: string[];
  chefTips: string[];
}

export interface Submission {
  id: string;
  timestamp: string;
  ingredients: string[];
  recipeName: string;
  prepTime: string;
  cookTime: string;
  chefTip: string;
  s3Url?: string;
  localPath?: string;
}

export interface ApiResponse {
  recipe: Recipe;
  saved: boolean;
  s3Url?: string;
  s3Error?: string;
  historyCount: number;
  cached?: boolean;
  isFallback?: boolean;
  isLocalLlm?: boolean;
}
