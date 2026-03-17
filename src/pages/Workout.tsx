import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Play, Pause, Square, Flame, Clock, Zap, Camera, ImagePlus, Share2, Download, Trophy, ChevronRight, ArrowLeft, RotateCcw } from "lucide-react";
import { WorkoutIntensity, INTENSITY_LABELS, INTENSITY_COLORS, caloriesPerSecond, blockCalories, formatDuration, formatDurationShort } from "@/lib/workoutCalories";
import { compressImage } from "@/lib/imageCompression";
import { ShareToFeedButton } from "@/components/ShareToFeedButton";
import { WorkoutWeeklyHistory } from "@/components/workout/WorkoutWeeklyHistory";
import { WorkoutShareCard } from "@/components/workout/WorkoutShareCard";

interface UserProfile {
  current_weight: number | null;
  height_cm: number | null;
  age: number | null;
  sex: string | null;
  name: string;
  avatar_url: string | null;
}

interface WorkoutBlock {
  id?: string;
  activity_type: WorkoutIntensity;
  intensity: string;
  duration_seconds: number;
  calories_burned: number;
}

type Phase = 'idle' | 'active' | 'paused' | 'summary' | 'history';

export default function Workout() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [phase, setPhase] = useState<Phase>('idle');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [currentIntensity, setCurrentIntensity] = useState<WorkoutIntensity>('walk');
  const [elapsed, setElapsed] = useState(0);
  const [currentBlockElapsed, setCurrentBlockElapsed] = useState(0);
  const [blocks, setBlocks] = useState<WorkoutBlock[]>([]);
  const [liveCalories, setLiveCalories] = useState(0);
  const [notes, setNotes] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedSessionId, setSavedSessionId] = useState<string | null>(null);
  const [showShareCard, setShowShareCard] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef(0);
  const blockStartRef = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const weight = profile?.current_weight ?? 70;

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("current_weight, height_cm, age, sex, name, avatar_url")
      .eq("id", user.id).single()
      .then(({ data }) => { if (data) setProfile(data as UserProfile); });
  }, [user]);

  // Timer
  useEffect(() => {
    if (phase === 'active') {
      timerRef.current = setInterval(() => {
        const now = Date.now();
        const totalElapsed = Math.floor((now - startTimeRef.current) / 1000);
        const blockElapsed = Math.floor((now - blockStartRef.current) / 1000);
        setElapsed(totalElapsed);
        setCurrentBlockElapsed(blockElapsed);

        // Calculate live calories: completed blocks + current block
        const completedCal = blocks.reduce((s, b) => s + b.calories_burned, 0);
        const currentCal = Math.round(caloriesPerSecond(currentIntensity, weight) * blockElapsed);
        setLiveCalories(completedCal + currentCal);
      }, 500);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [phase, blocks, currentIntensity, weight]);

  const handleStart = () => {
    startTimeRef.current = Date.now();
    blockStartRef.current = Date.now();
    setElapsed(0);
    setCurrentBlockElapsed(0);
    setBlocks([]);
    setLiveCalories(0);
    setPhase('active');
  };

  const handlePause = () => {
    // Finalize current block
    finalizeCurrentBlock();
    if (timerRef.current) clearInterval(timerRef.current);
    setPhase('paused');
  };

  const handleResume = () => {
    blockStartRef.current = Date.now();
    startTimeRef.current = Date.now() - elapsed * 1000;
    setCurrentBlockElapsed(0);
    setPhase('active');
  };

  const finalizeCurrentBlock = useCallback(() => {
    if (currentBlockElapsed < 1) return;
    const cal = blockCalories(currentIntensity, currentBlockElapsed, weight);
    setBlocks(prev => [...prev, {
      activity_type: currentIntensity,
      intensity: currentIntensity,
      duration_seconds: currentBlockElapsed,
      calories_burned: cal,
    }]);
  }, [currentIntensity, currentBlockElapsed, weight]);

  const switchIntensity = (newIntensity: WorkoutIntensity) => {
    if (newIntensity === currentIntensity) return;
    // Finalize current block and start new
    if (currentBlockElapsed > 0) {
      const cal = blockCalories(currentIntensity, currentBlockElapsed, weight);
      setBlocks(prev => [...prev, {
        activity_type: currentIntensity,
        intensity: currentIntensity,
        duration_seconds: currentBlockElapsed,
        calories_burned: cal,
      }]);
    }
    blockStartRef.current = Date.now();
    setCurrentBlockElapsed(0);
    setCurrentIntensity(newIntensity);
  };

  const handleFinish = () => {
    finalizeCurrentBlock();
    if (timerRef.current) clearInterval(timerRef.current);
    setPhase('summary');
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file);
      setPhotoFile(compressed);
      setPhotoPreview(URL.createObjectURL(compressed));
    } catch {
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const totalCalories = blocks.reduce((s, b) => s + b.calories_burned, 0);
  const totalDuration = blocks.reduce((s, b) => s + b.duration_seconds, 0);
  const mainType = blocks.length > 0
    ? blocks.reduce((best, b) => b.duration_seconds > best.duration_seconds ? b : best, blocks[0]).activity_type
    : currentIntensity;

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);

    let photoUrl: string | null = null;
    if (photoFile) {
      const ext = photoFile.name.split('.').pop();
      const path = `${user.id}/workout-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("workout-photos").upload(path, photoFile);
      if (!upErr) {
        const { data: urlData } = supabase.storage.from("workout-photos").getPublicUrl(path);
        photoUrl = urlData.publicUrl;
      }
    }

    const { data: session, error } = await supabase.from("workout_sessions").insert({
      user_id: user.id,
      workout_date: new Date().toISOString().split('T')[0],
      workout_type: mainType,
      status: 'completed',
      started_at: new Date(Date.now() - totalDuration * 1000).toISOString(),
      ended_at: new Date().toISOString(),
      total_duration_seconds: totalDuration,
      total_calories: totalCalories,
      notes: notes.trim() || null,
      photo_url: photoUrl,
    } as any).select('id').single();

    if (error || !session) {
      toast({ title: "Erro ao salvar", description: error?.message, variant: "destructive" });
      setSaving(false);
      return;
    }

    // Save blocks
    if (blocks.length > 0) {
      await supabase.from("workout_blocks").insert(
        blocks.map((b, i) => ({
          session_id: session.id,
          block_order: i,
          activity_type: b.activity_type,
          intensity: b.intensity,
          duration_seconds: b.duration_seconds,
          calories_burned: b.calories_burned,
        } as any))
      );
    }

    // Also record in activities table for dashboard compatibility
    await supabase.from("activities").insert({
      user_id: user.id,
      activity_date: new Date().toISOString().split('T')[0],
      activity_type: mainType === 'jog' ? 'run' : mainType,
      duration_minutes: Math.round(totalDuration / 60),
      calories_burned: totalCalories,
    });

    setSavedSessionId(session.id);
    setSaving(false);
    toast({ title: "Atividade salva! 🏆" });
  };

  const handleExternalShare = async () => {
    // Generate image from the share card and share it directly
    setShowShareCard(true);
    // Wait for the card to render
    setTimeout(async () => {
      const cardEl = document.getElementById('workout-share-card');
      if (!cardEl) {
        // Fallback to text
        const text = `🏆 Atividade concluída!\n⏱️ ${formatDurationShort(totalDuration)}\n🔥 ${totalCalories} kcal\n${INTENSITY_LABELS[mainType]}\n\n💪 #EloNutri`;
        const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank');
        return;
      }
      try {
        const html2canvas = (await import('html2canvas')).default;
        const canvas = await html2canvas(cardEl, { scale: 2, useCORS: true, backgroundColor: null });
        canvas.toBlob(async (blob) => {
          if (!blob) return;
          const file = new File([blob], 'elo-nutri-workout.png', { type: 'image/png' });
          if (navigator.share && navigator.canShare?.({ files: [file] })) {
            try {
              await navigator.share({ files: [file], title: 'Minha Atividade - Elo Nutri' });
            } catch { /* user cancelled */ }
          } else {
            // Fallback: download image
            const link = document.createElement('a');
            link.download = `elo-nutri-workout-${Date.now()}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
          }
        }, 'image/png');
      } catch {
        const text = `🏆 Atividade concluída!\n⏱️ ${formatDurationShort(totalDuration)}\n🔥 ${totalCalories} kcal\n${INTENSITY_LABELS[mainType]}\n\n💪 #EloNutri`;
        const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank');
      }
    }, 500);
  };

  const handleReset = () => {
    setPhase('idle');
    setBlocks([]);
    setElapsed(0);
    setCurrentBlockElapsed(0);
    setLiveCalories(0);
    setNotes('');
    setPhotoFile(null);
    setPhotoPreview(null);
    setSavedSessionId(null);
    setShowShareCard(false);
  };

  // IDLE phase
  if (phase === 'history') {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => setPhase('idle')} className="gap-1">
          <ArrowLeft className="h-4 w-4" /> Voltar
        </Button>
        <WorkoutWeeklyHistory />
      </div>
    );
  }

  if (phase === 'idle') {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold">🏃 Atividade Física</h1>
          <p className="text-muted-foreground text-sm">Caminhada, trote e corrida com rastreamento em tempo real</p>
        </div>

        <Card className="border-primary/20">
          <CardContent className="p-6 space-y-5">
            <div className="text-center space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Selecione a intensidade inicial</p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {(['walk', 'jog', 'run'] as WorkoutIntensity[]).map(type => (
                <button
                  key={type}
                  onClick={() => setCurrentIntensity(type)}
                  className={`rounded-xl p-4 text-center transition-all border-2 ${
                    currentIntensity === type
                      ? 'border-primary bg-primary/10 shadow-md scale-105'
                      : 'border-border hover:border-primary/40'
                  }`}
                >
                  <div className="text-2xl mb-1">{type === 'walk' ? '🚶' : type === 'jog' ? '🏃' : '🏃‍♂️'}</div>
                  <div className="text-xs font-semibold">{type === 'walk' ? 'Caminhada' : type === 'jog' ? 'Trote' : 'Corrida'}</div>
                </button>
              ))}
            </div>

            <Button onClick={handleStart} className="w-full h-14 text-lg gap-2 rounded-xl" size="lg">
              <Play className="h-6 w-6" /> Iniciar Atividade
            </Button>
          </CardContent>
        </Card>

        <Button variant="outline" className="w-full gap-2" onClick={() => setPhase('history')}>
          <Clock className="h-4 w-4" /> Histórico Semanal
        </Button>
      </div>
    );
  }

  // ACTIVE / PAUSED phase
  if (phase === 'active' || phase === 'paused') {
    const progressPct = Math.min(100, (elapsed / 3600) * 100); // 1h = 100%

    return (
      <div className="space-y-4">
        {/* Timer card */}
        <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10 overflow-hidden">
          <CardContent className="p-6 text-center space-y-4">
            {/* Status badge */}
            <Badge variant={phase === 'active' ? 'default' : 'secondary'} className="text-xs">
              {phase === 'active' ? '● Atividade em andamento' : '⏸ Pausado'}
            </Badge>

            {/* Big timer */}
            <div className="text-5xl font-black tracking-tight text-foreground tabular-nums">
              {formatDuration(elapsed)}
            </div>

            {/* Current intensity */}
            <div className="flex items-center justify-center gap-2">
              <span className="text-lg">{INTENSITY_LABELS[currentIntensity]}</span>
            </div>

            {/* Live calories */}
            <div className="flex justify-center gap-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-primary">{phase === 'active' ? liveCalories : totalCalories}</div>
                <div className="text-xs text-muted-foreground">kcal queimadas</div>
              </div>
            </div>

            {/* Progress bar */}
            <div className="space-y-1">
              <Progress value={progressPct} className="h-2" />
              <p className="text-[10px] text-muted-foreground">Bloco atual: {formatDuration(currentBlockElapsed)}</p>
            </div>
          </CardContent>
        </Card>

        {/* Intensity switcher */}
        <Card>
          <CardContent className="p-3">
            <p className="text-xs font-medium text-muted-foreground mb-2 text-center">Alternar intensidade</p>
            <div className="grid grid-cols-3 gap-2">
              {(['walk', 'jog', 'run'] as WorkoutIntensity[]).map(type => (
                <Button
                  key={type}
                  variant={currentIntensity === type ? 'default' : 'outline'}
                  size="sm"
                  className="text-xs h-10"
                  onClick={() => switchIntensity(type)}
                  disabled={phase === 'paused'}
                >
                  {type === 'walk' ? '🚶' : type === 'jog' ? '🏃' : '🏃‍♂️'} {type === 'walk' ? 'Caminhada' : type === 'jog' ? 'Trote' : 'Corrida'}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Blocks so far */}
        {blocks.length > 0 && (
          <Card>
            <CardContent className="p-3 space-y-1">
              <p className="text-xs font-semibold text-muted-foreground">Blocos:</p>
              {blocks.map((b, i) => (
                <div key={i} className="flex items-center justify-between text-xs py-1 px-2 rounded bg-secondary/50">
                  <span>{INTENSITY_LABELS[b.activity_type]}</span>
                  <span className="text-muted-foreground">{formatDurationShort(b.duration_seconds)} • {b.calories_burned} kcal</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Controls */}
        <div className="flex gap-3">
          {phase === 'active' ? (
            <>
              <Button variant="outline" className="flex-1 h-12 gap-2" onClick={handlePause}>
                <Pause className="h-5 w-5" /> Pausar
              </Button>
              <Button variant="destructive" className="flex-1 h-12 gap-2" onClick={handleFinish}>
                <Square className="h-5 w-5" /> Finalizar
              </Button>
            </>
          ) : (
            <>
              <Button className="flex-1 h-12 gap-2" onClick={handleResume}>
                <Play className="h-5 w-5" /> Retomar
              </Button>
              <Button variant="destructive" className="flex-1 h-12 gap-2" onClick={handleFinish}>
                <Square className="h-5 w-5" /> Finalizar
              </Button>
            </>
          )}
        </div>
      </div>
    );
  }

  // SUMMARY phase
  return (
    <div className="space-y-4">
      {showShareCard ? (
        <WorkoutShareCard
          totalDuration={totalDuration}
          totalCalories={totalCalories}
          mainType={mainType}
          blocks={blocks}
          photoUrl={photoPreview}
          userName={profile?.name || ''}
          onClose={() => setShowShareCard(false)}
        />
      ) : (
        <>
          {/* Victory header */}
          <div className="text-center space-y-2 pt-2">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mx-auto">
              <Trophy className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-2xl font-bold">Atividade Concluída! 🎉</h1>
            <p className="text-muted-foreground text-sm">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          </div>

          {/* Stats */}
          <Card className="border-primary/20">
            <CardContent className="p-5">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <Clock className="h-5 w-5 mx-auto mb-1 text-primary" />
                  <div className="text-xl font-bold">{formatDurationShort(totalDuration)}</div>
                  <div className="text-[10px] text-muted-foreground">Duração</div>
                </div>
                <div>
                  <Flame className="h-5 w-5 mx-auto mb-1 text-destructive" />
                  <div className="text-xl font-bold">{totalCalories}</div>
                  <div className="text-[10px] text-muted-foreground">kcal</div>
                </div>
                <div>
                  <Zap className="h-5 w-5 mx-auto mb-1 text-accent-foreground" />
                  <div className="text-xl font-bold">{blocks.length}</div>
                  <div className="text-[10px] text-muted-foreground">Blocos</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Blocks detail */}
          {blocks.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Detalhes por bloco</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5">
                {blocks.map((b, i) => (
                  <div key={i} className="flex items-center justify-between rounded-lg bg-secondary/50 p-2.5 text-sm">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px]">{i + 1}</Badge>
                      <span className="font-medium">{INTENSITY_LABELS[b.activity_type]}</span>
                    </div>
                    <span className="text-muted-foreground text-xs">{formatDurationShort(b.duration_seconds)} • {b.calories_burned} kcal</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Notes */}
          <Card>
            <CardContent className="p-4 space-y-3">
              <Textarea
                placeholder="Como foi sua atividade hoje? 💬"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={2}
                className="text-sm"
                maxLength={500}
              />

              {/* Photo */}
              {photoPreview ? (
                <div className="relative">
                  <img src={photoPreview} alt="Foto" className="w-full max-h-48 object-contain rounded-lg bg-muted/30" />
                  <Button size="icon" variant="destructive" className="absolute top-1 right-1 h-6 w-6" onClick={() => { setPhotoFile(null); setPhotoPreview(null); }}>
                    ✕
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => cameraRef.current?.click()}>
                    <Camera className="h-4 w-4" /> Tirar foto
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => fileRef.current?.click()}>
                    <ImagePlus className="h-4 w-4" /> Galeria
                  </Button>
                </div>
              )}
              <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageSelect} />
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="space-y-2">
            {!savedSessionId ? (
              <Button onClick={handleSave} className="w-full h-12 gap-2 text-base" disabled={saving}>
                <Trophy className="h-5 w-5" /> {saving ? 'Salvando...' : 'Salvar Atividade'}
              </Button>
            ) : (
              <>
                <ShareToFeedButton
                  activityType="workout"
                  defaultContent={`🏆 Atividade concluída!\n⏱️ ${formatDurationShort(totalDuration)} | 🔥 ${totalCalories} kcal\n${INTENSITY_LABELS[mainType]}\n\n${notes || '💪 Mais um treino no bolso!'}`}
                  metadata={{ totalDuration, totalCalories, mainType, blocks: blocks.length }}
                  photoUrl={photoPreview}
                  variant="default"
                  size="default"
                />

                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" className="gap-1.5" onClick={handleExternalShare}>
                    <Share2 className="h-4 w-4" /> WhatsApp
                  </Button>
                  <Button variant="outline" className="gap-1.5" onClick={() => setShowShareCard(true)}>
                    <Download className="h-4 w-4" /> Card visual
                  </Button>
                </div>
              </>
            )}

            <Button variant="ghost" className="w-full gap-1.5" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" /> Nova atividade
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
