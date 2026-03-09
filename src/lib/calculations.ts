export function calculateBMI(weightKg: number, heightCm: number): number {
  const heightM = heightCm / 100;
  return +(weightKg / (heightM * heightM)).toFixed(1);
}

export function getBMICategory(bmi: number): string {
  if (bmi < 18.5) return "Abaixo do peso";
  if (bmi < 25) return "Peso normal";
  if (bmi < 30) return "Sobrepeso";
  if (bmi < 35) return "Obesidade grau 1";
  if (bmi < 40) return "Obesidade grau 2";
  return "Obesidade grau 3";
}

// Mifflin-St Jeor
export function calculateBMR(
  weightKg: number,
  heightCm: number,
  age: number,
  sex: string
): number {
  if (sex === "male") {
    return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + 5);
  }
  return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age - 161);
}

const activityMultipliers: Record<string, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export function calculateTDEE(bmr: number, activityLevel: string): number {
  const multiplier = activityMultipliers[activityLevel] || 1.55;
  return Math.round(bmr * multiplier);
}

export function calculateCalorieGoal(
  tdee: number,
  goal: string
): number {
  switch (goal) {
    case "lose_weight":
      return Math.round(tdee - 400);
    case "maintain":
      return tdee;
    case "gain_muscle":
      return Math.round(tdee + 350);
    case "improve_habits":
      return tdee;
    default:
      return tdee;
  }
}

export const goalLabels: Record<string, string> = {
  lose_weight: "Emagrecer",
  maintain: "Manter peso",
  gain_muscle: "Ganhar massa",
  improve_habits: "Melhorar hábitos",
};

export const activityLabels: Record<string, string> = {
  sedentary: "Sedentário",
  light: "Levemente ativo",
  moderate: "Moderadamente ativo",
  active: "Muito ativo",
  very_active: "Extremamente ativo",
};
