// Food database with nutritional values per 100g
export interface FoodItem {
  name: string;
  aliases: string[];
  calories: number; // per 100g
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  processing: string;
  glycemic: string;
  defaultPortionG: number; // typical portion in grams
  portionLabel: string;
}

// Legacy local database kept for backward compatibility
export const foodDatabase: FoodItem[] = [];

const unitToGrams: Record<string, number> = {
  g: 1, kg: 1000, ml: 1, l: 1000,
  unidade: -1, "porção": -1, porcao: -1,
  colher: 15, "colher de sopa": 15, "colher de chá": 5,
  "xícara": 240, xicara: 240, fatia: 30, copo: 250,
};

export function findFood(query: string): FoodItem | null {
  return null;
}

export function calculateNutrition(food: FoodItem, quantityValue: number, unit: string) {
  let grams: number;
  const unitKey = unit.toLowerCase().trim();
  const conversionFactor = unitToGrams[unitKey];

  if (conversionFactor === undefined) {
    grams = quantityValue;
  } else if (conversionFactor === -1) {
    grams = quantityValue * food.defaultPortionG;
  } else {
    grams = quantityValue * conversionFactor;
  }

  const factor = grams / 100;
  return {
    calories: Math.round(food.calories * factor),
    protein: parseFloat((food.protein * factor).toFixed(1)),
    carbs: parseFloat((food.carbs * factor).toFixed(1)),
    fat: parseFloat((food.fat * factor).toFixed(1)),
    fiber: parseFloat((food.fiber * factor).toFixed(1)),
    processing: food.processing,
    glycemic: food.glycemic,
    grams: Math.round(grams),
  };
}

// Activity calorie estimation - MET values
const activityMETs: Record<string, Record<string, number>> = {
  walk:       { light: 2.5, moderate: 3.5, intense: 5.0 },
  run:        { light: 6.0, moderate: 8.0, intense: 11.0 },
  gym:        { light: 3.0, moderate: 5.0, intense: 8.0 },
  swim:       { light: 4.0, moderate: 6.0, intense: 10.0 },
  bike:       { light: 4.0, moderate: 6.0, intense: 10.0 },
  yoga:       { light: 2.5, moderate: 3.0, intense: 4.0 },
  dance:      { light: 3.0, moderate: 5.0, intense: 7.5 },
  hike:       { light: 4.0, moderate: 6.0, intense: 8.0 },
  stretch:    { light: 2.0, moderate: 2.5, intense: 3.0 },
  boxing:     { light: 5.0, moderate: 7.5, intense: 10.0 },
  jiujitsu:   { light: 5.0, moderate: 7.0, intense: 10.0 },
  functional: { light: 3.5, moderate: 5.5, intense: 8.0 },
  steps:      { light: 2.5, moderate: 3.5, intense: 5.0 },
  pilates:    { light: 2.5, moderate: 3.5, intense: 5.0 },
  crossfit:   { light: 5.0, moderate: 8.0, intense: 11.0 },
  other:      { light: 3.0, moderate: 5.0, intense: 7.0 },
};

export function calculateActivityCalories(
  activityType: string,
  durationMinutes: number,
  intensity: string,
  weightKg: number
): number {
  const mets = activityMETs[activityType] || activityMETs.other;
  const met = mets[intensity] || mets.moderate;
  const hours = durationMinutes / 60;
  return Math.round(met * weightKg * hours);
}

export function calculateStepsCalories(steps: number, weightKg: number): number {
  // ~0.04 kcal per step per kg is a rough estimate
  // More precise: average step = 0.7m, walking MET ~3.5
  const km = steps * 0.0007; // average stride ~0.7m
  const hours = km / 5; // assume 5km/h pace
  return Math.round(3.5 * weightKg * hours);
}

export const activityLabels: Record<string, string> = {
  walk: "🚶 Caminhada",
  run: "🏃 Corrida",
  gym: "🏋️ Musculação",
  swim: "🏊 Natação",
  bike: "🚴 Ciclismo",
  yoga: "🧘 Yoga",
  dance: "💃 Dança",
  hike: "🥾 Trilha",
  stretch: "🤸 Alongamento",
  boxing: "🥊 Boxe",
  jiujitsu: "🥋 Jiu-Jitsu",
  functional: "💪 Treino Funcional",
  steps: "👟 Passos",
  pilates: "🧘 Pilates",
  crossfit: "🔥 CrossFit",
  other: "⚡ Outro",
};

export const intensityLabels: Record<string, string> = {
  light: "Leve",
  moderate: "Moderada",
  intense: "Intensa",
};
