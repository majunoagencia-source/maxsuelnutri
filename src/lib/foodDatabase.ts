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

export const foodDatabase: FoodItem[] = [
  // Grãos e cereais
  { name: "Arroz branco cozido", aliases: ["arroz", "arroz branco"], calories: 130, protein: 2.7, carbs: 28, fat: 0.3, fiber: 0.4, processing: "minimally_processed", glycemic: "high", defaultPortionG: 150, portionLabel: "1 porção (150g)" },
  { name: "Arroz integral cozido", aliases: ["arroz integral"], calories: 112, protein: 2.6, carbs: 23, fat: 0.9, fiber: 1.8, processing: "minimally_processed", glycemic: "moderate", defaultPortionG: 150, portionLabel: "1 porção (150g)" },
  { name: "Feijão cozido", aliases: ["feijão", "feijao"], calories: 77, protein: 5.0, carbs: 14, fat: 0.5, fiber: 8.7, processing: "natural", glycemic: "low", defaultPortionG: 100, portionLabel: "1 concha (100g)" },
  { name: "Aveia", aliases: ["aveia", "aveia em flocos"], calories: 389, protein: 16.9, carbs: 66, fat: 6.9, fiber: 10.6, processing: "minimally_processed", glycemic: "moderate", defaultPortionG: 30, portionLabel: "3 colheres (30g)" },
  { name: "Pão francês", aliases: ["pão", "pao", "pão francês", "pao frances"], calories: 300, protein: 8.0, carbs: 58, fat: 3.1, fiber: 2.3, processing: "processed", glycemic: "high", defaultPortionG: 50, portionLabel: "1 unidade (50g)" },
  { name: "Pão integral", aliases: ["pão integral", "pao integral"], calories: 247, protein: 13, carbs: 41, fat: 3.4, fiber: 6.8, processing: "minimally_processed", glycemic: "moderate", defaultPortionG: 50, portionLabel: "1 fatia (50g)" },
  { name: "Macarrão cozido", aliases: ["macarrão", "macarrao", "massa", "espaguete"], calories: 131, protein: 5.0, carbs: 25, fat: 1.1, fiber: 1.8, processing: "processed", glycemic: "moderate", defaultPortionG: 200, portionLabel: "1 porção (200g)" },

  // Carnes e proteínas
  { name: "Frango grelhado", aliases: ["frango", "peito de frango", "frango grelhado"], calories: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0, processing: "natural", glycemic: "low", defaultPortionG: 120, portionLabel: "1 filé (120g)" },
  { name: "Carne bovina", aliases: ["carne", "carne bovina", "bife", "carne moída", "patinho"], calories: 250, protein: 26, carbs: 0, fat: 15, fiber: 0, processing: "natural", glycemic: "low", defaultPortionG: 120, portionLabel: "1 bife (120g)" },
  { name: "Carne de porco", aliases: ["porco", "lombo", "bisteca"], calories: 242, protein: 27, carbs: 0, fat: 14, fiber: 0, processing: "natural", glycemic: "low", defaultPortionG: 120, portionLabel: "1 porção (120g)" },
  { name: "Peixe grelhado", aliases: ["peixe", "tilápia", "tilapia", "salmão", "atum"], calories: 130, protein: 26, carbs: 0, fat: 2.7, fiber: 0, processing: "natural", glycemic: "low", defaultPortionG: 120, portionLabel: "1 filé (120g)" },
  { name: "Ovo", aliases: ["ovo", "ovo cozido", "ovo frito", "ovos"], calories: 155, protein: 13, carbs: 1.1, fat: 11, fiber: 0, processing: "natural", glycemic: "low", defaultPortionG: 50, portionLabel: "1 unidade (50g)" },
  { name: "Atum em lata", aliases: ["atum enlatado", "atum em lata"], calories: 116, protein: 26, carbs: 0, fat: 0.8, fiber: 0, processing: "processed", glycemic: "low", defaultPortionG: 80, portionLabel: "1 lata drenada (80g)" },

  // Laticínios
  { name: "Leite integral", aliases: ["leite", "leite integral"], calories: 61, protein: 3.2, carbs: 4.8, fat: 3.3, fiber: 0, processing: "minimally_processed", glycemic: "low", defaultPortionG: 200, portionLabel: "1 copo (200ml)" },
  { name: "Leite desnatado", aliases: ["leite desnatado"], calories: 34, protein: 3.4, carbs: 5.0, fat: 0.1, fiber: 0, processing: "minimally_processed", glycemic: "low", defaultPortionG: 200, portionLabel: "1 copo (200ml)" },
  { name: "Iogurte natural", aliases: ["iogurte", "iogurte natural"], calories: 63, protein: 5.0, carbs: 4.7, fat: 3.3, fiber: 0, processing: "minimally_processed", glycemic: "low", defaultPortionG: 170, portionLabel: "1 pote (170g)" },
  { name: "Iogurte grego", aliases: ["iogurte grego"], calories: 97, protein: 9.0, carbs: 3.6, fat: 5.0, fiber: 0, processing: "minimally_processed", glycemic: "low", defaultPortionG: 170, portionLabel: "1 pote (170g)" },
  { name: "Queijo mussarela", aliases: ["queijo", "mussarela", "queijo mussarela"], calories: 280, protein: 28, carbs: 2.2, fat: 17, fiber: 0, processing: "processed", glycemic: "low", defaultPortionG: 30, portionLabel: "1 fatia (30g)" },
  { name: "Queijo cottage", aliases: ["cottage"], calories: 98, protein: 11, carbs: 3.4, fat: 4.3, fiber: 0, processing: "processed", glycemic: "low", defaultPortionG: 50, portionLabel: "2 colheres (50g)" },
  { name: "Requeijão", aliases: ["requeijão", "requeijao"], calories: 257, protein: 7.5, carbs: 3.5, fat: 24, fiber: 0, processing: "processed", glycemic: "low", defaultPortionG: 30, portionLabel: "1 colher (30g)" },

  // Frutas
  { name: "Banana", aliases: ["banana"], calories: 89, protein: 1.1, carbs: 23, fat: 0.3, fiber: 2.6, processing: "natural", glycemic: "moderate", defaultPortionG: 120, portionLabel: "1 unidade (120g)" },
  { name: "Maçã", aliases: ["maçã", "maca", "maça"], calories: 52, protein: 0.3, carbs: 14, fat: 0.2, fiber: 2.4, processing: "natural", glycemic: "low", defaultPortionG: 150, portionLabel: "1 unidade (150g)" },
  { name: "Laranja", aliases: ["laranja"], calories: 47, protein: 0.9, carbs: 12, fat: 0.1, fiber: 2.4, processing: "natural", glycemic: "low", defaultPortionG: 180, portionLabel: "1 unidade (180g)" },
  { name: "Morango", aliases: ["morango", "morangos"], calories: 32, protein: 0.7, carbs: 7.7, fat: 0.3, fiber: 2.0, processing: "natural", glycemic: "low", defaultPortionG: 100, portionLabel: "1 porção (100g)" },
  { name: "Manga", aliases: ["manga"], calories: 60, protein: 0.8, carbs: 15, fat: 0.4, fiber: 1.6, processing: "natural", glycemic: "moderate", defaultPortionG: 150, portionLabel: "1 fatia (150g)" },
  { name: "Abacate", aliases: ["abacate"], calories: 160, protein: 2.0, carbs: 8.5, fat: 15, fiber: 6.7, processing: "natural", glycemic: "low", defaultPortionG: 100, portionLabel: "½ unidade (100g)" },
  { name: "Mamão", aliases: ["mamão", "mamao"], calories: 43, protein: 0.5, carbs: 11, fat: 0.3, fiber: 1.7, processing: "natural", glycemic: "moderate", defaultPortionG: 150, portionLabel: "1 fatia (150g)" },
  { name: "Uva", aliases: ["uva", "uvas"], calories: 69, protein: 0.7, carbs: 18, fat: 0.2, fiber: 0.9, processing: "natural", glycemic: "moderate", defaultPortionG: 100, portionLabel: "1 cacho pequeno (100g)" },
  { name: "Melancia", aliases: ["melancia"], calories: 30, protein: 0.6, carbs: 7.6, fat: 0.2, fiber: 0.4, processing: "natural", glycemic: "high", defaultPortionG: 200, portionLabel: "1 fatia (200g)" },

  // Vegetais e legumes
  { name: "Alface", aliases: ["alface", "salada"], calories: 15, protein: 1.4, carbs: 2.9, fat: 0.2, fiber: 1.3, processing: "natural", glycemic: "low", defaultPortionG: 50, portionLabel: "1 porção (50g)" },
  { name: "Tomate", aliases: ["tomate"], calories: 18, protein: 0.9, carbs: 3.9, fat: 0.2, fiber: 1.2, processing: "natural", glycemic: "low", defaultPortionG: 100, portionLabel: "1 unidade (100g)" },
  { name: "Cenoura", aliases: ["cenoura"], calories: 41, protein: 0.9, carbs: 10, fat: 0.2, fiber: 2.8, processing: "natural", glycemic: "low", defaultPortionG: 80, portionLabel: "1 unidade (80g)" },
  { name: "Brócolis", aliases: ["brócolis", "brocolis"], calories: 34, protein: 2.8, carbs: 7, fat: 0.4, fiber: 2.6, processing: "natural", glycemic: "low", defaultPortionG: 100, portionLabel: "1 porção (100g)" },
  { name: "Batata cozida", aliases: ["batata", "batata cozida"], calories: 77, protein: 2.0, carbs: 17, fat: 0.1, fiber: 2.2, processing: "natural", glycemic: "moderate", defaultPortionG: 150, portionLabel: "1 unidade (150g)" },
  { name: "Batata doce", aliases: ["batata doce", "batata-doce"], calories: 86, protein: 1.6, carbs: 20, fat: 0.1, fiber: 3.0, processing: "natural", glycemic: "moderate", defaultPortionG: 150, portionLabel: "1 unidade (150g)" },
  { name: "Mandioca cozida", aliases: ["mandioca", "aipim", "macaxeira"], calories: 125, protein: 0.6, carbs: 30, fat: 0.2, fiber: 1.8, processing: "natural", glycemic: "high", defaultPortionG: 100, portionLabel: "1 pedaço (100g)" },
  { name: "Chuchu", aliases: ["chuchu"], calories: 19, protein: 0.8, carbs: 4.5, fat: 0.1, fiber: 1.7, processing: "natural", glycemic: "low", defaultPortionG: 100, portionLabel: "1 porção (100g)" },
  { name: "Abobrinha", aliases: ["abobrinha"], calories: 17, protein: 1.2, carbs: 3.1, fat: 0.3, fiber: 1.0, processing: "natural", glycemic: "low", defaultPortionG: 100, portionLabel: "1 porção (100g)" },

  // Oleaginosas e sementes
  { name: "Castanha do Pará", aliases: ["castanha", "castanha do pará", "castanha do para"], calories: 659, protein: 14, carbs: 12, fat: 67, fiber: 7.5, processing: "natural", glycemic: "low", defaultPortionG: 10, portionLabel: "2 unidades (10g)" },
  { name: "Amendoim", aliases: ["amendoim"], calories: 567, protein: 26, carbs: 16, fat: 49, fiber: 8.5, processing: "natural", glycemic: "low", defaultPortionG: 30, portionLabel: "1 punhado (30g)" },
  { name: "Granola", aliases: ["granola"], calories: 471, protein: 10, carbs: 64, fat: 20, fiber: 7.0, processing: "processed", glycemic: "moderate", defaultPortionG: 40, portionLabel: "4 colheres (40g)" },

  // Industrializados comuns
  { name: "Suco de laranja", aliases: ["suco", "suco de laranja"], calories: 45, protein: 0.7, carbs: 10, fat: 0.2, fiber: 0.2, processing: "processed", glycemic: "moderate", defaultPortionG: 250, portionLabel: "1 copo (250ml)" },
  { name: "Café com leite", aliases: ["café com leite", "cafe com leite"], calories: 40, protein: 1.8, carbs: 4.5, fat: 1.5, fiber: 0, processing: "minimally_processed", glycemic: "low", defaultPortionG: 200, portionLabel: "1 xícara (200ml)" },
  { name: "Café preto", aliases: ["café", "cafe", "café preto"], calories: 2, protein: 0.3, carbs: 0, fat: 0, fiber: 0, processing: "natural", glycemic: "low", defaultPortionG: 100, portionLabel: "1 xícara (100ml)" },
];

// Unit conversion to grams
export const unitToGrams: Record<string, number> = {
  g: 1,
  kg: 1000,
  ml: 1,
  l: 1000,
  unidade: -1, // use defaultPortionG
  porção: -1,
  porcao: -1,
  colher: 15,
  "colher de sopa": 15,
  "colher de chá": 5,
  "colher de cha": 5,
  xícara: 240,
  xicara: 240,
  fatia: 30,
  copo: 250,
};

export function findFood(query: string): FoodItem | null {
  const q = query.toLowerCase().trim();
  // Exact name match first
  const exact = foodDatabase.find(f => f.name.toLowerCase() === q);
  if (exact) return exact;
  // Alias match
  const alias = foodDatabase.find(f => f.aliases.some(a => q.includes(a) || a.includes(q)));
  return alias || null;
}

export function calculateNutrition(food: FoodItem, quantityValue: number, unit: string) {
  let grams: number;
  const unitKey = unit.toLowerCase().trim();
  const conversionFactor = unitToGrams[unitKey];

  if (conversionFactor === undefined) {
    // Unknown unit, assume grams
    grams = quantityValue;
  } else if (conversionFactor === -1) {
    // Use default portion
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

// Activity calorie estimation
// MET values by activity type and intensity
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
  // Calories = MET × weight(kg) × duration(hours)
  const hours = durationMinutes / 60;
  return Math.round(met * weightKg * hours);
}

export const activityLabels: Record<string, string> = {
  walk: "Caminhada",
  run: "Corrida",
  gym: "Musculação",
  swim: "Natação",
  bike: "Ciclismo",
  yoga: "Yoga",
  dance: "Dança",
  hike: "Trilha",
  stretch: "Alongamento",
  other: "Outro",
};

export const intensityLabels: Record<string, string> = {
  light: "Leve",
  moderate: "Moderada",
  intense: "Intensa",
};
