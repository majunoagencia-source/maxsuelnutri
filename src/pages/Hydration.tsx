import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Droplets, Plus, TrendingUp } from "lucide-react";
import { format, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";

const WATER_GOAL = 2500;
const QUICK_AMOUNTS = [200, 300, 500, 1000];

export default function Hydration() {
  const { user } = useAuth();
  const { toast } = useToast();
  const today = new Date().toISOString().split("T")[0];
  const [todayMl, setTodayMl] = useState(0);
  const [weeklyData, setWeeklyData] = useState<{ date: string; ml: number }[]>([]);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    const weekAgo = subDays(new Date(), 6).toISOString().split("T")[0];
    const [todayRes, weekRes] = await Promise.all([
      supabase.from("daily_logs").select("water_ml").eq("user_id", user.id).eq("log_date", today).maybeSingle(),
      supabase.from("daily_logs").select("log_date, water_ml").eq("user_id", user.id).gte("log_date", weekAgo).order("log_date"),
    ]);
    setTodayMl(todayRes.data?.water_ml || 0);
    if (weekRes.data) {
      setWeeklyData(weekRes.data.map((d) => ({ date: d.log_date, ml: d.water_ml || 0 })));
    }
  }, [user, today]);

  useEffect(() => { loadData(); }, [loadData]);

  const addWater = async (ml: number) => {
    if (!user) return;
    setSaving(true);
    const newTotal = todayMl + ml;
    const { error } = await supabase.from("daily_logs").upsert(
      { user_id: user.id, log_date: today, water_ml: newTotal },
      { onConflict: "user_id,log_date" }
    );
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      setTodayMl(newTotal);
      if (newTotal >= WATER_GOAL) toast({ title: "🎉 Meta de água atingida!" });
    }
    setSaving(false);
  };

  const pct = Math.min(100, (todayMl / WATER_GOAL) * 100);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">💧 Hidratação</h1>

      {/* Today's progress */}
      <Card>
        <CardContent className="p-6 text-center space-y-4">
          <Droplets className="h-12 w-12 mx-auto text-wellness-blue" />
          <div className="text-4xl font-bold text-primary">{todayMl} ml</div>
          <Progress value={pct} className="h-4" />
          <p className="text-sm text-muted-foreground">
            {pct >= 100 ? "🎉 Meta atingida!" : `Faltam ${WATER_GOAL - todayMl} ml para a meta de ${WATER_GOAL} ml`}
          </p>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {QUICK_AMOUNTS.map((ml) => (
              <Button key={ml} variant="outline" disabled={saving} onClick={() => addWater(ml)} className="flex-col h-auto py-3">
                <Plus className="h-4 w-4 mb-1" />
                <span className="text-lg font-bold">{ml >= 1000 ? `${ml / 1000}L` : `${ml}ml`}</span>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Weekly history */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-4 w-4" /> Histórico Semanal
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-2 h-32">
            {Array.from({ length: 7 }).map((_, i) => {
              const date = subDays(new Date(), 6 - i).toISOString().split("T")[0];
              const entry = weeklyData.find((d) => d.date === date);
              const ml = entry?.ml || 0;
              const barPct = Math.min(100, (ml / WATER_GOAL) * 100);
              const isToday = date === today;
              return (
                <div key={date} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] text-muted-foreground">{ml > 0 ? `${ml}` : ""}</span>
                  <div className="w-full bg-muted rounded-t-sm overflow-hidden" style={{ height: "80px" }}>
                    <div
                      className={`w-full rounded-t-sm transition-all ${isToday ? "bg-primary" : "bg-primary/50"}`}
                      style={{ height: `${barPct}%`, marginTop: `${100 - barPct}%` }}
                    />
                  </div>
                  <span className={`text-[10px] ${isToday ? "font-bold text-primary" : "text-muted-foreground"}`}>
                    {format(new Date(date + "T12:00:00"), "EEE", { locale: ptBR })}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
