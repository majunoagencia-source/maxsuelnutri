import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Share2, Camera, ImagePlus, X, Loader2 } from "lucide-react";
import { cropImageToSquare } from "@/lib/imageCompression";
import html2canvas from "html2canvas";

export interface ShareableMetric {
  label: string;
  value: string;
  color?: string;
}

interface ShareableCardProps {
  /** Card type identifier */
  type: "workout" | "fasting" | "meal" | "achievement";
  /** Main title */
  title: string;
  /** Subtitle / date */
  subtitle?: string;
  /** Array of metrics to display */
  metrics: ShareableMetric[];
  /** Badge / achievement icon or emoji */
  badge?: string;
  /** Optional motivational quote */
  quote?: string;
  /** Optional user name */
  userName?: string;
  /** Pre-loaded photo URL */
  photoUrl?: string | null;
  /** Whether to allow adding photo */
  allowPhoto?: boolean;
  /** Callback to close */
  onClose?: () => void;
  /** Gradient colors for the border */
  gradient?: string;
}

const TYPE_CONFIG: Record<string, { emoji: string; label: string; gradient: string }> = {
  workout: { emoji: "🏆", label: "Atividade Concluída!", gradient: "linear-gradient(145deg, hsl(160 55% 42%), hsl(160 55% 30%))" },
  fasting: { emoji: "🕐", label: "Jejum Finalizado!", gradient: "linear-gradient(145deg, hsl(35 90% 50%), hsl(35 80% 38%))" },
  meal: { emoji: "🍽️", label: "Refeição Registrada!", gradient: "linear-gradient(145deg, hsl(340 65% 50%), hsl(340 55% 38%))" },
  achievement: { emoji: "🏅", label: "Conquista Desbloqueada!", gradient: "linear-gradient(145deg, hsl(50 90% 50%), hsl(45 85% 40%))" },
};

export function ShareableCard({
  type,
  title,
  subtitle,
  metrics,
  badge,
  quote,
  userName,
  photoUrl: initialPhoto,
  allowPhoto = true,
  onClose,
  gradient,
}: ShareableCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string | null>(initialPhoto || null);
  const [generating, setGenerating] = useState(false);

  const config = TYPE_CONFIG[type] || TYPE_CONFIG.workout;
  const dateStr = new Date().toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await cropImageToSquare(file, 1400, 0.92);
      setPhoto(URL.createObjectURL(compressed));
    } catch {
      setPhoto(URL.createObjectURL(file));
    }
    e.target.value = "";
  };

  const captureCard = async (): Promise<Blob | null> => {
    if (!cardRef.current) return null;
    setGenerating(true);
    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: Math.max(3, window.devicePixelRatio || 1),
        useCORS: true,
        backgroundColor: null,
        logging: false,
      });
      return new Promise((resolve) => {
        canvas.toBlob((blob) => {
          setGenerating(false);
          resolve(blob);
        }, "image/png");
      });
    } catch {
      setGenerating(false);
      return null;
    }
  };

  const handleDownload = async () => {
    const blob = await captureCard();
    if (!blob) return;
    const link = document.createElement("a");
    link.download = `elo-nutri-${type}-${Date.now()}.png`;
    link.href = URL.createObjectURL(blob);
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const handleShare = async () => {
    const blob = await captureCard();
    if (!blob) return;
    const file = new File([blob], `elo-nutri-${type}.png`, { type: "image/png" });
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `${config.label} - Elo Nutri` });
      } catch { /* user cancelled */ }
    } else {
      // Fallback: download
      const link = document.createElement("a");
      link.download = `elo-nutri-${type}-${Date.now()}.png`;
      link.href = URL.createObjectURL(blob);
      link.click();
      URL.revokeObjectURL(link.href);
    }
  };

  return (
    <div className="space-y-4">
      {onClose && (
        <Button variant="ghost" size="sm" onClick={onClose} className="gap-1">
          ← Voltar
        </Button>
      )}

      {/* Photo controls */}
      {allowPhoto && !photo && (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => cameraRef.current?.click()}>
            <Camera className="h-4 w-4" /> Tirar foto
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => galleryRef.current?.click()}>
            <ImagePlus className="h-4 w-4" /> Galeria
          </Button>
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageSelect} />
          <input ref={galleryRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
        </div>
      )}

      {/* The visual card */}
      <div
        ref={cardRef}
        id="shareable-card"
        className="rounded-2xl overflow-hidden shadow-2xl"
        style={{ background: gradient || config.gradient, padding: "2px" }}
      >
        <div className="rounded-2xl bg-card p-5 space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img src="/pwa-icon-192.png" alt="Elo Nutri" className="h-7 w-7 rounded-lg" />
              <span className="font-bold text-xs text-primary">Elo Nutri</span>
            </div>
            <span className="text-[10px] text-muted-foreground">{dateStr}</span>
          </div>

          {/* Photo — square crop, preserving aspect ratio */}
          {photo && (
            <div className="relative w-full aspect-square overflow-hidden rounded-xl bg-muted/20">
              <img
                src={photo}
                alt="Foto do usuário para o card compartilhável"
                className="absolute inset-0 w-full h-full object-cover rounded-xl"
                crossOrigin="anonymous"
              />
              {allowPhoto && (
                <Button
                  size="icon"
                  variant="destructive"
                  className="absolute top-2 right-2 h-6 w-6 opacity-80 hover:opacity-100"
                  onClick={() => setPhoto(null)}
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
            </div>
          )}

          {/* Title area */}
          <div className="text-center">
            <div className="text-3xl mb-1">{badge || config.emoji}</div>
            <h3 className="text-lg font-bold leading-tight">{title}</h3>
            {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
            {userName && <p className="text-[10px] text-muted-foreground">{userName}</p>}
          </div>

          {/* Metrics */}
          {metrics.length > 0 && (
            <div className={`grid gap-2 ${metrics.length === 1 ? "grid-cols-1" : metrics.length === 2 ? "grid-cols-2" : metrics.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
              {metrics.map((m, i) => (
                <div key={i} className="rounded-xl bg-primary/10 p-3 text-center">
                  <div className={`text-xl font-black ${m.color || "text-primary"}`}>{m.value}</div>
                  <div className="text-[10px] text-muted-foreground">{m.label}</div>
                </div>
              ))}
            </div>
          )}

          {/* Quote */}
          <div className="text-center">
            <p className="text-xs text-muted-foreground italic">{quote || "💪 Cada passo conta!"}</p>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" className="gap-1.5" onClick={handleDownload} disabled={generating}>
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Baixar imagem
        </Button>
        <Button className="gap-1.5" onClick={handleShare} disabled={generating}>
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}
          Compartilhar
        </Button>
      </div>
    </div>
  );
}
