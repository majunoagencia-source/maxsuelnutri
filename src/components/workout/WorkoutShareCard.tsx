import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, Share2 } from "lucide-react";
import { INTENSITY_LABELS, formatDurationShort, WorkoutIntensity } from "@/lib/workoutCalories";
import html2canvas from "html2canvas";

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
  const cardRef = useRef<HTMLDivElement>(null);

  const handleDownload = async () => {
    if (!cardRef.current) return;
    try {
      const canvas = await html2canvas(cardRef.current, { scale: 2, useCORS: true, backgroundColor: null });
      const link = document.createElement('a');
      link.download = `elo-nutri-workout-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch {
      // fallback
    }
  };

  const handleShare = async () => {
    if (!cardRef.current) return;
    try {
      const canvas = await html2canvas(cardRef.current, { scale: 2, useCORS: true, backgroundColor: null });
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], 'elo-nutri-workout.png', { type: 'image/png' });
        if (navigator.share && navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: 'Minha Atividade - Elo Nutri' });
        } else {
          // Fallback: download
          handleDownload();
        }
      }, 'image/png');
    } catch {
      handleDownload();
    }
  };

  const dateStr = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={onClose} className="gap-1">
        <ArrowLeft className="h-4 w-4" /> Voltar
      </Button>

      {/* Shareable card */}
      <div
        ref={cardRef}
        id="workout-share-card"
        className="rounded-2xl overflow-hidden shadow-2xl"
        style={{
          background: 'linear-gradient(145deg, hsl(160 55% 42%), hsl(160 55% 30%))',
          padding: '2px',
        }}
      >
        <div className="rounded-2xl bg-card p-6 space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img src="/pwa-icon-192.png" alt="Elo Nutri" className="h-8 w-8 rounded-lg" />
              <span className="font-bold text-sm text-primary">Elo Nutri</span>
            </div>
            <span className="text-[10px] text-muted-foreground">{dateStr}</span>
          </div>

          {/* Photo — square crop */}
          {photoUrl && (
            <div className="w-full aspect-square overflow-hidden rounded-xl bg-muted/30">
              <img src={photoUrl} alt="" className="w-full h-full object-cover rounded-xl" />
            </div>
          )}

          {/* Title */}
          <div className="text-center">
            <div className="text-3xl mb-1">🏆</div>
            <h3 className="text-lg font-bold">Atividade Concluída!</h3>
            {userName && <p className="text-xs text-muted-foreground">{userName}</p>}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-primary/10 p-3 text-center">
              <div className="text-2xl font-black text-primary">{formatDurationShort(totalDuration)}</div>
              <div className="text-[10px] text-muted-foreground">Duração</div>
            </div>
            <div className="rounded-xl bg-destructive/10 p-3 text-center">
              <div className="text-2xl font-black text-destructive">{totalCalories}</div>
              <div className="text-[10px] text-muted-foreground">kcal queimadas</div>
            </div>
          </div>

          {/* Blocks */}
          {blocks.length > 1 && (
            <div className="space-y-1">
              {blocks.map((b, i) => (
                <div key={i} className="flex justify-between text-xs py-1 px-2 rounded bg-secondary/50">
                  <span>{INTENSITY_LABELS[b.activity_type]}</span>
                  <span className="text-muted-foreground">{formatDurationShort(b.duration_seconds)} • {b.calories_burned} kcal</span>
                </div>
              ))}
            </div>
          )}

          {/* Footer */}
          <div className="text-center">
            <p className="text-xs text-muted-foreground italic">💪 Cada passo conta!</p>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" className="gap-1.5" onClick={handleDownload}>
          <Download className="h-4 w-4" /> Baixar imagem
        </Button>
        <Button className="gap-1.5" onClick={handleShare}>
          <Share2 className="h-4 w-4" /> Compartilhar
        </Button>
      </div>
    </div>
  );
}
