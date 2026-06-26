export type MealCategory = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';

export interface FoodItem {
  name: string;
  calories: number; // kcal
  protein: number;  // grams
  carbs: number;    // grams
  fat: number;      // grams
  servingSize: string; // e.g. "1 piece", "100g"
  servingAmount: number; // multiplier
}

export interface MealLog {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  servingSize: string;
  servingAmount: number;
  category: MealCategory;
  date: string; // YYYY-MM-DD
  timestamp: number;
}

export interface DailyTargets {
  calories: number;
  proteinRatio: number; // percentage, e.g. 30 (for 30%)
  carbsRatio: number;   // percentage, e.g. 40 (for 40%)
  fatRatio: number;     // percentage, e.g. 30 (for 30%)
}

export interface CustomFood {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  servingSize: string;
}
