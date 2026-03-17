import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Lightbulb, BarChart3 } from "lucide-react";

interface WeeklyData {
  totalMeals: number;
  totalCalories: number;
  totalWater: number;
  avgSleep: number;
  totalActivity: number;
  daysTracked: number;
}

interface Insight {
  emoji: string;
  text: string;
  type: "positive" | "negative" | "neutral";
}

export function WeeklyInsights() {
  const { user } = useAuth();
  const [thisWeek, setThisWeek] = useState<WeeklyData | null>(null);
  const [lastWeek, setLastWeek] = useState<WeeklyData | null>(null);
  const [insights, setInsights] = useState<Insight[]>([]);

  useEffect(() => {
    if (!user) return;

    const fetchWeekData = async (startDate: string, endDate: string): Promise<WeeklyData> => {
      const [meals, logs, activities, sleep] = await Promise.all([
        supabase.from("meals").select("calories, meal_date").eq("user_id", user.id).gte("meal_date", startDate).lte("meal_date", endDate),
        supabase.from("daily_logs").select("water_ml, log_date").eq("user_id", user.id).gte("log_date", startDate).lte("log_date", endDate),
        supabase.from("activities").select("duration_minutes, activity_date").eq("user_id", user.id).gte("activity_date", startDate).lte("activity_date", endDate),
        supabase.from("sleep_logs").select("duration_hours, sleep_date").eq("user_id", user.id).gte("sleep_date", startDate).lte("sleep_date", endDate),
      ]);

      const totalCalories = meals.data?.reduce((s, m) => s + (m.calories || 0), 0) ?? 0;
      const totalWater = logs.data?.reduce((s, l) => s + (l.water_ml || 0), 0) ?? 0;
      const sleepData = sleep.data || [];
      const avgSleep = sleepData.length > 0
        ? sleepData.reduce((s, sl) => s + Number(sl.duration_hours || 0), 0) / sleepData.length
        : 0;
      const totalActivity = activities.data?.reduce((s, a) => s + (a.duration_minutes || 0), 0) ?? 0;
      const daysTracked = new Set([
        ...(meals.data || []).map(m => m.meal_date),
        ...(logs.data || []).map(l => l.log_date),
      ]).size;

      return {
        totalMeals: meals.data?.length || 0,
        totalCalories,
        totalWater,
        avgSleep,
        totalActivity,
        daysTracked,
      };
    };

    const load = async () => {
      const now = new Date();
      const thisWeekStart = new Date(now);
      thisWeekStart.setDate(now.getDate() - now.getDay());
      const lastWeekStart = new Date(thisWeekStart);
      lastWeekStart.setDate(lastWeekStart.getDate() - 7);
      const lastWeekEnd = new Date(thisWeekStart);
      lastWeekEnd.setDate(lastWeekEnd.getDate() - 1);

      const tw = await fetchWeekData(thisWeekStart.toISOString().split("T")[0], now.toISOString().split("T")[0]);
      const lw = await fetchWeekData(lastWeekStart.toISOString().split("T")[0], lastWeekEnd.toISOString().split("T")[0]);

      setThisWeek(tw);
      setLastWeek(lw);

      // Generate insights (correlations)
      const newInsights: Insight[] = [];

      // Sleep vs calories correlation
      if (tw.avgSleep >= 7 && tw.totalCalories > 0) {
        newInsights.push({
          emoji: "😴",
          text: "Seu sono médio está ótimo (≥7h). Isso ajuda no controle alimentar!",
          type: "positive",
        });
      } else if (tw.avgSleep > 0 && tw.avgSleep < 6) {
        newInsights.push({
          emoji: "⚠️",
          text: "Sono abaixo de 6h pode aumentar a fome e dificultar o controle calórico.",
          type: "negative",
        });
      }

      // Activity correlation
      if (tw.totalActivity >= 150) {
        newInsights.push({
          emoji: "🏆",
          text: "Você atingiu 150+ min de atividade semanal — meta da OMS!",
          type: "positive",
        });
      } else if (tw.totalActivity > 0) {
        newInsights.push({
          emoji: "🏃",
          text: `${tw.totalActivity} min de atividade esta semana. Meta OMS: 150 min.`,
          type: "neutral",
        });
      }

      // Water
      const avgWaterPerDay = tw.daysTracked > 0 ? tw.totalWater / tw.daysTracked : 0;
      if (avgWaterPerDay >= 2000) {
        newInsights.push({
          emoji: "💧",
          text: "Boa hidratação! Média diária acima de 2L.",
          type: "positive",
        });
      } else if (avgWaterPerDay > 0) {
        newInsights.push({
          emoji: "💧",
          text: `Média de ${Math.round(avgWaterPerDay)}ml/dia. Tente chegar a 2.5L!`,
          type: "negative",
        });
      }

      // Comparison with last week
      if (lw.totalCalories > 0 && tw.totalCalories > 0) {
        const calDiff = ((tw.totalCalories - lw.totalCalories) / lw.totalCalories) * 100;
        if (Math.abs(calDiff) > 10) {
          newInsights.push({
            emoji: calDiff > 0 ? "📈" : "📉",
            text: `Calorias ${calDiff > 0 ? "+" : ""}${calDiff.toFixed(0)}% comparado à semana passada.`,
            type: calDiff > 0 ? "neutral" : "positive",
          });
        }
      }

      if (lw.totalActivity > 0 && tw.totalActivity > 0) {
        const actDiff = ((tw.totalActivity - lw.totalActivity) / lw.totalActivity) * 100;
        if (actDiff > 10) {
          newInsights.push({
            emoji: "💪",
            text: `Atividade física +${actDiff.toFixed(0)}% vs semana passada. Parabéns!`,
            type: "positive",
          });
        }
      }

      setInsights(newInsights);
    };

    load();
  }, [user]);

  if (!thisWeek || (thisWeek.daysTracked === 0 && insights.length === 0)) return null;

  const compareValue = (current: number, previous: number) => {
    if (previous === 0) return null;
    const diff = ((current - previous) / previous) * 100;
    return diff;
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-primary" /> Resumo Semanal
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Stats comparison */}
        {thisWeek && lastWeek && (
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Calorias", current: thisWeek.totalCalories, prev: lastWeek.totalCalories, unit: "kcal" },
              { label: "Atividade", current: thisWeek.totalActivity, prev: lastWeek.totalActivity, unit: "min" },
              { label: "Água média", current: thisWeek.daysTracked > 0 ? Math.round(thisWeek.totalWater / thisWeek.daysTracked) : 0, prev: lastWeek.daysTracked > 0 ? Math.round(lastWeek.totalWater / lastWeek.daysTracked) : 0, unit: "ml" },
              { label: "Sono médio", current: Math.round(thisWeek.avgSleep * 10) / 10, prev: Math.round(lastWeek.avgSleep * 10) / 10, unit: "h" },
            ].map(item => {
              const diff = compareValue(item.current, item.prev);
              return (
                <div key={item.label} className="bg-muted/50 rounded-lg p-2.5">
                  <p className="text-[10px] text-muted-foreground">{item.label}</p>
                  <p className="text-sm font-bold">{item.current} {item.unit}</p>
                  {diff !== null && (
                    <div className={`flex items-center gap-0.5 text-[10px] ${diff > 0 ? "text-wellness-green" : diff < 0 ? "text-wellness-pink" : "text-muted-foreground"}`}>
                      {diff > 0 ? <TrendingUp className="h-3 w-3" /> : diff < 0 ? <TrendingDown className="h-3 w-3" /> : null}
                      {diff > 0 ? "+" : ""}{diff.toFixed(0)}%
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Insights */}
        {insights.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold flex items-center gap-1.5">
              <Lightbulb className="h-3.5 w-3.5 text-accent" /> Insights
            </p>
            {insights.map((insight, i) => (
              <div key={i} className={`flex items-start gap-2 text-xs p-2 rounded-lg ${
                insight.type === "positive" ? "bg-wellness-green/10 text-foreground" :
                insight.type === "negative" ? "bg-wellness-pink/10 text-foreground" :
                "bg-muted/50 text-foreground"
              }`}>
                <span>{insight.emoji}</span>
                <span>{insight.text}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
