import { ShareableCard, ShareableMetric } from "@/components/ShareableCard";

interface Props {
  badgeName: string;
  badgeIcon: string;
  badgeDescription?: string;
  userName?: string;
  onClose: () => void;
}

export function AchievementShareCard({ badgeName, badgeIcon, badgeDescription, userName, onClose }: Props) {
  const metrics: ShareableMetric[] = [];

  return (
    <ShareableCard
      type="achievement"
      title={badgeName}
      subtitle={badgeDescription}
      badge={badgeIcon}
      metrics={metrics}
      userName={userName}
      allowPhoto={false}
      onClose={onClose}
      quote="🌟 A consistência transforma!"
      gradient="linear-gradient(145deg, hsl(50 90% 50%), hsl(45 85% 40%))"
    />
  );
}
