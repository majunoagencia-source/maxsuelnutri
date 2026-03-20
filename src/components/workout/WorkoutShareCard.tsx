import { INTENSITY_LABELS, formatDurationShort, WorkoutIntensity } from "@/lib/workoutCalories";
import { ShareableCard, ShareableMetric } from "@/components/ShareableCard";

interface WorkoutBlock {
  activity_type: WorkoutIntensity;
  duration_seconds: number;
  calories_burned: number;
}

interface Props {
  totalDuration: number;
  totalCalories: number;
  mainType: WorkoutIntensity;
  blocks: WorkoutBlock[];
  photoUrl: string | null;
  userName: string;
  onClose: () => void;
}

export function WorkoutShareCard({ totalDuration, totalCalories, mainType, blocks, photoUrl, userName, onClose }: Props) {
  const metrics: ShareableMetric[] = [
    { label: "Duração", value: formatDurationShort(totalDuration) },
    { label: "kcal queimadas", value: String(totalCalories), color: "text-destructive" },
  ];

  const subtitle = blocks.length > 1
    ? blocks.map(b => `${INTENSITY_LABELS[b.activity_type]}: ${formatDurationShort(b.duration_seconds)}`).join(" • ")
    : INTENSITY_LABELS[mainType];

  return (
    <ShareableCard
      type="workout"
      title="Atividade Concluída!"
      subtitle={subtitle}
      metrics={metrics}
      userName={userName}
      photoUrl={photoUrl}
      onClose={onClose}
      quote="💪 Cada passo conta!"
    />
  );
}
