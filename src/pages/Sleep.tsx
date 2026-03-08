import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Moon, Sun, TrendingUp, Star } from "lucide-react";
import { format, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";

const qualityLabels: Record<string, { label: string; emoji: string; color: string }> = {
  good: { label: "Boa", emoji: "😊", color: "text-primary" },
  medium: { label: "Média", emoji: "😐", color: "text-accent" },
  bad: { label: "Ruim", emoji: "😴", color: "text-destructive" },
};

interface SleepLog {
  id: string;
  sleep_date: string;
  slept_at: string;
  woke_at: string;
  duration_hours: number;
  quality: string;
}

export default function SleepPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const today = new Date().toISOString().split("T")[0];
  const [sleptAt, setSleptAt] = useState("22:00");
  const [wokeAt, setWokeAt] = useState("06:00");
  const [quality, setQuality] = useState("medium");
  const [saving, setSaving] = useState(false);
  const [todayLog, setTodayLog] = useState<SleepLog | null>(null);
  const [history, setHistory] = useState<SleepLog[]>([]);

  const loadData = useCallback(async () => {
    if (!user) return;
    const monthAgo = subDays(new Date(), 30).toISOString().split("T")[0];
    const [todayRes, histRes] = await Promise.all([
      supabase.from("sleep_logs").select("*").eq("user_id", user.id).eq("sleep_date", today).maybeSingle(),
      supabase.from("sleep_logs").select("*").eq("user_id", user.id).gte("sleep_date", monthAgo).order("sleep_date", { ascending: false }),
    ]);
    if (todayRes.data) {
      const log = todayRes.data as SleepLog;
      setTodayLog(log);
      setSleptAt(format(new Date(log.slept_at), "HH:mm"));
      setWokeAt(format(new Date(log.woke_at), "HH:mm"));
      setQuality(log.quality);
    }
    if (histRes.data) setHistory(histRes.data as SleepLog[]);
  }, [user, today]);

  useEffect(() => { loadData(); }, [loadData]);

  const saveSleep = async () => {
    if (!user) return;
    setSaving(true);
    // Build timestamps: slept_at is yesterday if hour > woke_at hour
    const sleptHour = parseInt(sleptAt.split(":")[0]);
    const wokeHour = parseInt(wokeAt.split(":")[0]);
    const baseDate = new Date(today + "T00:00:00");
    const sleptDate = sleptHour > wokeHour ? subDays(baseDate, 1) : baseDate;
    const sleptTimestamp = new Date(`${format(sleptDate, "yyyy-MM-dd")}T${sleptAt}:00`).toISOString();
    const wokeTimestamp = new Date(`${today}T${wokeAt}:00`).toISOString();

    const payload = {
      user_id: user.id,
      sleep_date: today,
      slept_at: sleptTimestamp,
      woke_at: wokeTimestamp,
      quality,
    };

    const { error } = await supabase.from("sleep_logs").upsert(payload, { onConflict: "user_id,sleep_date" });
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Sono registrado! 🌙" });
      loadData();
    }
    setSaving(false);
  };

  // Calculate averages
  const weekLogs = history.filter((l) => new Date(l.sleep_date) >= subDays(new Date(), 7));
  const monthLogs = history;
  const weekAvg = weekLogs.length > 0 ? weekLogs.reduce((s, l) => s + Number(l.duration_hours), 0) / weekLogs.length : 0;
  const monthAvg = monthLogs.length > 0 ? monthLogs.reduce((s, l) => s + Number(l.duration_hours), 0) / monthLogs.length : 0;

  const getSleepFeedback = (avg: number) => {
    if (avg >= 7.5) return { text: "Excelente! Seu sono está ótimo.", color: "text-primary" };
    if (avg >= 6) return { text: "Razoável. Tente dormir um pouco mais.", color: "text-accent" };
    return { text: "Atenção! Priorize descansar mais.", color: "text-destructive" };
  };

  const feedback = weekAvg > 0 ? getSleepFeedback(weekAvg) : null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">🌙 Sono</h1>

      {/* Register sleep */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Registrar sono de hoje</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1 text-sm font-medium mb-1">
                <Moon className="h-4 w-4 text-wellness-purple" /> Dormiu às
              </label>
              <Input type="time" value={sleptAt} onChange={(e) => setSleptAt(e.target.value)} />
            </div>
            <div>
              <label className="flex items-center gap-1 text-sm font-medium mb-1">
                <Sun className="h-4 w-4 text-wellness-orange" /> Acordou às
              </label>
              <Input type="time" value={wokeAt} onChange={(e) => setWokeAt(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="flex items-center gap-1 text-sm font-medium mb-1">
              <Star className="h-4 w-4 text-accent" /> Qualidade
            </label>
            <Select value={quality} onValueChange={setQuality}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(qualityLabels).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v.emoji} {v.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {todayLog && (
            <p className="text-sm text-primary font-medium">
              ✅ Hoje: {Number(todayLog.duration_hours).toFixed(1)}h — {qualityLabels[todayLog.quality]?.emoji} {qualityLabels[todayLog.quality]?.label}
            </p>
          )}
          <Button onClick={saveSleep} disabled={saving} className="w-full">
            {saving ? "Salvando..." : todayLog ? "Atualizar registro" : "💾 Salvar"}
          </Button>
        </CardContent>
      </Card>

      {/* Averages */}
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground">Média semanal</p>
            <p className="text-2xl font-bold text-primary">{weekAvg > 0 ? `${weekAvg.toFixed(1)}h` : "—"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground">Média mensal</p>
            <p className="text-2xl font-bold text-primary">{monthAvg > 0 ? `${monthAvg.toFixed(1)}h` : "—"}</p>
          </CardContent>
        </Card>
      </div>

      {feedback && (
        <Card>
          <CardContent className="p-4">
            <p className={`text-sm font-medium ${feedback.color}`}>{feedback.text}</p>
          </CardContent>
        </Card>
      )}

      {/* History */}
      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4" /> Últimos registros
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {history.slice(0, 10).map((l) => (
              <div key={l.id} className="flex items-center justify-between rounded-lg bg-secondary p-3">
                <div>
                  <p className="text-sm font-medium">{format(new Date(l.sleep_date + "T12:00:00"), "dd/MM · EEEE", { locale: ptBR })}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(l.slept_at), "HH:mm")} → {format(new Date(l.woke_at), "HH:mm")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold">{Number(l.duration_hours).toFixed(1)}h</p>
                  <span className="text-xs">{qualityLabels[l.quality]?.emoji}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
