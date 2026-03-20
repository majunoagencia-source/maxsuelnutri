import { ShareableCard, ShareableMetric } from "@/components/ShareableCard";

interface Props {
  goalHours: number;
  totalElapsedSeconds: number;
  startedAt: string;
  endedAt: string;
  userName?: string;
  onClose: () => void;
}

export function FastingShareCard({ goalHours, totalElapsedSeconds, startedAt, endedAt, userName, onClose }: Props) {
  const h = Math.floor(totalElapsedSeconds / 3600);
  const m = Math.floor((totalElapsedSeconds % 3600) / 60);
  const pct = Math.min(100, (totalElapsedSeconds / (goalHours * 3600)) * 100);

  const startTime = new Date(startedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const endTime = new Date(endedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  const metrics: ShareableMetric[] = [
    { label: "Tempo total", value: `${h}h${m.toString().padStart(2, "0")}m` },
    { label: "Meta", value: `${goalHours}h` },
    { label: "Concluído", value: `${pct.toFixed(0)}%`, color: pct >= 100 ? "text-primary" : "text-muted-foreground" },
  ];

  return (
    <ShareableCard
      type="fasting"
      title="Jejum Finalizado!"
      subtitle={`${startTime} → ${endTime}`}
      metrics={metrics}
      userName={userName}
      photoUrl={null}
      onClose={onClose}
      quote="🧘 Disciplina é liberdade!"
    />
  );
}
