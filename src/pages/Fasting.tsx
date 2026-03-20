import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Timer, Play, Pause, Square, Clock, Flame, Brain, Zap, Heart, Shield, Share2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { FastingShareCard } from "@/components/fasting/FastingShareCard";

const GOAL_OPTIONS = [12, 14, 16, 18, 24];

interface FastingSession {
  id: string;
  goal_hours: number;
  started_at: string;
  paused_at: string | null;
  ended_at: string | null;
  total_paused_seconds: number;
  status: string;
}

const timelineEvents = [
  { hours: 0, icon: Flame, title: "Início", desc: "O corpo começa a usar a glicose disponível como energia." },
  { hours: 4, icon: Zap, title: "Glicose reduzindo", desc: "Os níveis de insulina começam a cair gradualmente." },
  { hours: 8, icon: Flame, title: "Queima de gordura", desc: "O corpo começa a acessar reservas de gordura para energia." },
  { hours: 12, icon: Heart, title: "Cetose leve", desc: "Início da produção de corpos cetônicos, fonte alternativa de energia." },
  { hours: 16, icon: Brain, title: "Autofagia", desc: "O corpo intensifica a reciclagem celular, removendo componentes danificados." },
  { hours: 20, icon: Shield, title: "Autofagia profunda", desc: "Processos de renovação celular mais intensos." },
  { hours: 24, icon: Zap, title: "Renovação", desc: "Níveis elevados de hormônio do crescimento e reparo celular." },
];

export default function Fasting() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeSession, setActiveSession] = useState<FastingSession | null>(null);
  const [history, setHistory] = useState<FastingSession[]>([]);
  const [selectedGoal, setSelectedGoal] = useState(16);
  const [elapsed, setElapsed] = useState(0);
  const [shareSession, setShareSession] = useState<FastingSession | null>(null);
  const [userName, setUserName] = useState("");

  const loadData = useCallback(async () => {
    if (!user) return;
    const [activeRes, histRes, profileRes] = await Promise.all([
      supabase.from("fasting_sessions").select("*").eq("user_id", user.id).in("status", ["active", "paused"]).order("started_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("fasting_sessions").select("*").eq("user_id", user.id).in("status", ["completed", "cancelled"]).order("started_at", { ascending: false }).limit(10),
      supabase.from("profiles").select("name").eq("id", user.id).single(),
    ]);
    if (activeRes.data) {
      setActiveSession(activeRes.data as FastingSession);
      setSelectedGoal(activeRes.data.goal_hours);
    } else {
      setActiveSession(null);
    }
    if (histRes.data) setHistory(histRes.data as FastingSession[]);
    if (profileRes.data) setUserName(profileRes.data.name || "");
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (!activeSession || activeSession.status !== "active") {
      if (activeSession?.status === "paused") {
        const pausedAt = new Date(activeSession.paused_at!).getTime();
        const started = new Date(activeSession.started_at).getTime();
        setElapsed(Math.floor((pausedAt - started) / 1000) - activeSession.total_paused_seconds);
      }
      return;
    }
    const update = () => {
      const started = new Date(activeSession.started_at).getTime();
      const now = Date.now();
      setElapsed(Math.floor((now - started) / 1000) - activeSession.total_paused_seconds);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [activeSession]);

  const startFasting = async () => {
    if (!user) return;
    const { error } = await supabase.from("fasting_sessions").insert({ user_id: user.id, goal_hours: selectedGoal, status: "active" });
    if (error) toast({ title: "Erro", description: error.message, variant: "destructive" });
    else { toast({ title: "Jejum iniciado! 🕐" }); loadData(); }
  };

  const pauseFasting = async () => {
    if (!activeSession) return;
    const { error } = await supabase.from("fasting_sessions").update({ status: "paused", paused_at: new Date().toISOString() }).eq("id", activeSession.id);
    if (error) toast({ title: "Erro", description: error.message, variant: "destructive" });
    else loadData();
  };

  const resumeFasting = async () => {
    if (!activeSession || !activeSession.paused_at) return;
    const pausedSecs = Math.floor((Date.now() - new Date(activeSession.paused_at).getTime()) / 1000);
    const { error } = await supabase.from("fasting_sessions").update({ status: "active", paused_at: null, total_paused_seconds: activeSession.total_paused_seconds + pausedSecs }).eq("id", activeSession.id);
    if (error) toast({ title: "Erro", description: error.message, variant: "destructive" });
    else loadData();
  };

  const endFasting = async (cancel = false) => {
    if (!activeSession) return;
    let totalPaused = activeSession.total_paused_seconds;
    if (activeSession.status === "paused" && activeSession.paused_at) {
      totalPaused += Math.floor((Date.now() - new Date(activeSession.paused_at).getTime()) / 1000);
    }
    const endedAt = new Date().toISOString();
    const { error } = await supabase.from("fasting_sessions").update({
      status: cancel ? "cancelled" : "completed", ended_at: endedAt, paused_at: null, total_paused_seconds: totalPaused,
    }).eq("id", activeSession.id);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ title: cancel ? "Jejum cancelado" : "Jejum finalizado! ✅" });
      if (!cancel) {
        // Show share card
        const dur = Math.floor((new Date(endedAt).getTime() - new Date(activeSession.started_at).getTime()) / 1000) - totalPaused;
        setShareSession({ ...activeSession, ended_at: endedAt, total_paused_seconds: totalPaused, status: "completed" });
      }
      loadData();
    }
  };

  const goalSecs = selectedGoal * 3600;
  const pct = Math.min(100, (elapsed / goalSecs) * 100);
  const elapsedHours = elapsed / 3600;

  const formatTime = (totalSecs: number) => {
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // Share card view
  if (shareSession) {
    const dur = shareSession.ended_at
      ? Math.floor((new Date(shareSession.ended_at).getTime() - new Date(shareSession.started_at).getTime()) / 1000) - shareSession.total_paused_seconds
      : elapsed;
    return (
      <div className="space-y-6">
        <FastingShareCard
          goalHours={shareSession.goal_hours}
          totalElapsedSeconds={dur}
          startedAt={shareSession.started_at}
          endedAt={shareSession.ended_at || new Date().toISOString()}
          userName={userName}
          onClose={() => setShareSession(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">🕐 Jejum Intermitente</h1>

      <Card>
        <CardContent className="p-6 text-center space-y-4">
          {activeSession ? (
            <>
              <p className="text-sm text-muted-foreground">Meta: {activeSession.goal_hours}h</p>
              <div className="text-5xl font-bold tabular-nums text-primary">{formatTime(elapsed)}</div>
              <Progress value={pct} className="h-4" />
              <p className="text-sm text-muted-foreground">{pct.toFixed(1)}% concluído</p>
              <div className="flex gap-3 justify-center flex-wrap">
                {activeSession.status === "active" ? (
                  <Button variant="outline" onClick={pauseFasting}><Pause className="h-4 w-4 mr-1" /> Pausar</Button>
                ) : (
                  <Button variant="outline" onClick={resumeFasting}><Play className="h-4 w-4 mr-1" /> Retomar</Button>
                )}
                <Button onClick={() => endFasting(false)}><Square className="h-4 w-4 mr-1" /> Finalizar</Button>
                <Button variant="destructive" size="sm" onClick={() => endFasting(true)}>Cancelar</Button>
              </div>
            </>
          ) : (
            <>
              <Timer className="h-12 w-12 mx-auto text-muted-foreground" />
              <p className="text-muted-foreground">Escolha sua meta e inicie o jejum</p>
              <div className="flex gap-2 justify-center flex-wrap">
                {GOAL_OPTIONS.map((g) => (
                  <Button key={g} variant={selectedGoal === g ? "default" : "outline"} size="sm" onClick={() => setSelectedGoal(g)}>
                    {g}h
                  </Button>
                ))}
              </div>
              <Button className="w-full" onClick={startFasting}><Play className="h-4 w-4 mr-1" /> Iniciar Jejum</Button>
            </>
          )}
        </CardContent>
      </Card>

      {/* Educational timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">📚 O que acontece no seu corpo</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {timelineEvents.filter(e => e.hours <= selectedGoal).map((event, i) => {
              const reached = activeSession && elapsedHours >= event.hours;
              return (
                <div key={i} className={`flex gap-3 items-start ${reached ? "opacity-100" : "opacity-50"}`}>
                  <div className={`flex-shrink-0 rounded-full p-2 ${reached ? "bg-primary/20" : "bg-muted"}`}>
                    <event.icon className={`h-4 w-4 ${reached ? "text-primary" : "text-muted-foreground"}`} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{event.hours}h — {event.title}</p>
                    <p className="text-xs text-muted-foreground">{event.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-[10px] text-muted-foreground">
            ⚠️ Informações educativas. Consulte um profissional de saúde antes de iniciar qualquer protocolo de jejum.
          </p>
        </CardContent>
      </Card>

      {/* History */}
      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">📋 Histórico</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {history.map((s) => {
              const dur = s.ended_at
                ? Math.floor((new Date(s.ended_at).getTime() - new Date(s.started_at).getTime()) / 1000) - s.total_paused_seconds
                : 0;
              return (
                <div key={s.id} className="flex items-center justify-between rounded-lg bg-secondary p-3">
                  <div>
                    <p className="text-sm font-medium">Meta: {s.goal_hours}h</p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(s.started_at), "dd/MM · HH:mm", { locale: ptBR })}
                    </p>
                  </div>
                  <div className="text-right flex items-center gap-2">
                    <div>
                      <p className="text-sm font-bold">{formatTime(dur)}</p>
                      <span className={`text-[10px] font-medium ${s.status === "completed" ? "text-primary" : "text-destructive"}`}>
                        {s.status === "completed" ? "✅ Concluído" : "❌ Cancelado"}
                      </span>
                    </div>
                    {s.status === "completed" && (
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShareSession(s)}>
                        <Share2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
