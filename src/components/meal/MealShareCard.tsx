import { ShareableCard, ShareableMetric } from "@/components/ShareableCard";

const mealTypeLabels: Record<string, string> = {
  breakfast: "Café da manhã",
  lunch: "Almoço",
  dinner: "Jantar",
  snack: "Lanche",
};

const mealTypeEmojis: Record<string, string> = {
  breakfast: "☕",
  lunch: "🍛",
  dinner: "🍽️",
  snack: "🍎",
};

interface Props {
  mealType: string;
  items: string[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  photoUrl?: string | null;
  onClose: () => void;
}

export function MealShareCard({ mealType, items, calories, protein, carbs, fat, photoUrl, onClose }: Props) {
  const metrics: ShareableMetric[] = [
    { label: "Calorias", value: `${calories}`, color: "text-primary" },
    { label: "Proteína", value: `${protein.toFixed(0)}g` },
    { label: "Carboidrato", value: `${carbs.toFixed(0)}g` },
    { label: "Gordura", value: `${fat.toFixed(0)}g` },
  ];

  return (
    <ShareableCard
      type="meal"
      title={`${mealTypeEmojis[mealType] || "🍽️"} ${mealTypeLabels[mealType] || "Refeição"}`}
      subtitle={items.join(", ")}
      metrics={metrics}
      photoUrl={photoUrl}
      onClose={onClose}
      quote="🥗 Você é o que você come!"
      gradient="linear-gradient(145deg, hsl(340 65% 50%), hsl(340 55% 38%))"
    />
  );
}
