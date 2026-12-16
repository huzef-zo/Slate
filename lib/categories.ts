import type { Category } from "./types";

/** The 8 labelled chart hues — always paired with a direct label + %. */
export const CHART = [
  "#19C37D",
  "#E9B44C",
  "#4D7CFE",
  "#D64FA6",
  "#39C6E8",
  "#F04E4E",
  "#8B5CF6",
  "#0EA5A0",
] as const;

export function chartHue(hue: number): string {
  return CHART[((hue % CHART.length) + CHART.length) % CHART.length];
}

export const DEFAULT_CATEGORIES: Category[] = [
  // — 32 expense categories —
  { id: "fee", label: "transaction fee", icon: "Receipt", type: "expense", hue: 0 },
  { id: "laundry", label: "laundry", icon: "Shirt", type: "expense", hue: 1 },
  { id: "hygiene", label: "hygiene", icon: "Bath", type: "expense", hue: 2 },
  { id: "shopping", label: "Shopping", icon: "ShoppingCart", type: "expense", hue: 3 },
  { id: "food", label: "Food", icon: "UtensilsCrossed", type: "expense", hue: 4 },
  { id: "phone", label: "Phone", icon: "Smartphone", type: "expense", hue: 5 },
  { id: "entertainment", label: "Entertainment", icon: "Gamepad2", type: "expense", hue: 6 },
  { id: "education", label: "Education", icon: "GraduationCap", type: "expense", hue: 7 },
  { id: "beauty", label: "Beauty", icon: "Scissors", type: "expense", hue: 0 },
  { id: "sports", label: "Sports", icon: "PersonStanding", type: "expense", hue: 1 },
  { id: "social", label: "Social", icon: "Users", type: "expense", hue: 2 },
  { id: "transport", label: "Transportation", icon: "Bus", type: "expense", hue: 3 },
  { id: "clothing", label: "Clothing", icon: "Shirt", type: "expense", hue: 4 },
  { id: "car", label: "Car", icon: "Car", type: "expense", hue: 5 },
  { id: "alcohol", label: "Alcohol", icon: "Wine", type: "expense", hue: 6 },
  { id: "cigarettes", label: "Cigarettes", icon: "Cigarette", type: "expense", hue: 7 },
  { id: "electronics", label: "Electronics", icon: "Monitor", type: "expense", hue: 0 },
  { id: "travel", label: "Travel", icon: "Plane", type: "expense", hue: 1 },
  { id: "health", label: "Health", icon: "HeartPulse", type: "expense", hue: 2 },
  { id: "pets", label: "Pets", icon: "PawPrint", type: "expense", hue: 3 },
  { id: "repairs", label: "Repairs", icon: "Wrench", type: "expense", hue: 4 },
  { id: "housing", label: "Housing", icon: "House", type: "expense", hue: 5 },
  { id: "home", label: "Home", icon: "Sofa", type: "expense", hue: 6 },
  { id: "gifts", label: "Gifts", icon: "Gift", type: "expense", hue: 7 },
  { id: "donations", label: "Donations", icon: "HandHeart", type: "expense", hue: 0 },
  { id: "lottery", label: "Lottery", icon: "Dices", type: "expense", hue: 1 },
  { id: "snacks", label: "Snacks", icon: "Popcorn", type: "expense", hue: 2 },
  { id: "kids", label: "Kids", icon: "Baby", type: "expense", hue: 3 },
  { id: "coffee", label: "Coffee", icon: "Coffee", type: "expense", hue: 4 },
  { id: "taxes", label: "Taxes", icon: "Landmark", type: "expense", hue: 5 },
  { id: "insurance", label: "Insurance", icon: "ShieldCheck", type: "expense", hue: 6 },
  { id: "books", label: "Books", icon: "BookOpen", type: "expense", hue: 7 },
  // — 7 income categories (the Settings tile opens the category manager) —
  { id: "allowance", label: "allowance", icon: "ArrowDownToLine", type: "income", hue: 0 },
  { id: "salary", label: "Salary", icon: "Briefcase", type: "income", hue: 1 },
  { id: "investments", label: "Investments", icon: "TrendingUp", type: "income", hue: 2 },
  { id: "parttime", label: "Part-Time", icon: "HandCoins", type: "income", hue: 3 },
  { id: "bonus", label: "Bonus", icon: "Trophy", type: "income", hue: 4 },
  { id: "others", label: "Others", icon: "Coins", type: "income", hue: 5 },
  { id: "settings", label: "Settings", icon: "Settings", type: "income", hue: 6 },
];
