import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { Zap } from "lucide-react";

function getToday() {
  return new Date().toISOString().split("T")[0];
}

export function DailyScoreWidget() {
  const { user } = useAuth();
  const [score, setScore] = useState<number | null>(null);
  const [breakdown, setBreakdown] = useState({ water: 0, meals: 0, sleep: 0, activity: 0, fasting: 0 });

  useEffect(() => {
    if (!user) return;
    const today = getToday();

    const calc = async () => {
      const [logRes, mealsRes, actRes, sleepRes, fastRes] = await Promise.all([
        supabase.from("daily_logs").select("water_ml").eq("user_id", user.id).eq("log_date", today).maybeSingle(),
        supabase.from("meals").select("calories").eq("user_id", user.id).eq("meal_date", today),
        supabase.from("activities").select("duration_minutes").eq("user_id", user.id).eq("activity_date", today),
        supabase.from("sleep_logs").select("duration_hours").eq("user_id", user.id).eq("sleep_date", today).maybeSingle(),
        supabase.from("fasting_sessions").select("status").eq("user_id", user.id).in("status", ["active", "completed"]).gte("started_at", today + "T00:00:00").limit(1).maybeSingle(),
      ]);

      // Water score (0-25): 2500ml = 25 points
      const waterMl = logRes.data?.water_ml || 0;
      const waterScore = Math.min(25, Math.round((waterMl / 2500) * 25));

      // Meals score (0-25): at least 3 meals = 25 points
      const mealCount = mealsRes.data?.length || 0;
      const mealsScore = Math.min(25, Math.round((mealCount / 3) * 25));

      // Sleep score (0-20): 7-9h = 20 points
      const sleepH = sleepRes.data ? Number(sleepRes.data.duration_hours) : 0;
      const sleepScore = sleepH >= 7 ? 20 : Math.round((sleepH / 7) * 20);

      // Activity score (0-20): 30 min = 20 points
      const actMin = actRes.data?.reduce((s, a) => s + (a.duration_minutes || 0), 0) ?? 0;
      const actScore = Math.min(20, Math.round((actMin / 30) * 20));

      // Fasting score (0-10): any fasting today = 10 points
      const fastScore = fastRes.data ? 10 : 0;

      const total = waterScore + mealsScore + sleepScore + actScore + fastScore;
      setScore(total);
      setBreakdown({ water: waterScore, meals: mealsScore, sleep: sleepScore, activity: actScore, fasting: fastScore });
    };

    calc();
  }, [user]);

  if (score === null) return null;

  const getColor = () => {
    if (score >= 80) return "text-wellness-green";
    if (score >= 50) return "text-wellness-orange";
    return "text-wellness-pink";
  };

  const getEmoji = () => {
    if (score >= 80) return "🔥";
    if (score >= 50) return "💪";
    if (score >= 30) return "😐";
    return "😴";
  };

  const getMessage = () => {
    if (score >= 80) return "Dia excelente!";
    if (score >= 50) return "Bom progresso!";
    if (score >= 30) return "Pode melhorar";
    return "Comece suas atividades";
  };

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 36 36">
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="hsl(var(--muted))"
                strokeWidth="3"
              />
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="hsl(var(--primary))"
                strokeWidth="3"
                strokeDasharray={`${score}, 100`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className={`text-lg font-bold ${getColor()}`}>{score}</span>
            </div>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-accent" />
              <span className="text-sm font-semibold">Score do Dia {getEmoji()}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">{getMessage()}</p>
            <div className="flex gap-1 mt-2 flex-wrap">
              {[
                { label: "💧", val: breakdown.water, max: 25 },
                { label: "🍽️", val: breakdown.meals, max: 25 },
                { label: "😴", val: breakdown.sleep, max: 20 },
                { label: "🏃", val: breakdown.activity, max: 20 },
                { label: "⏱️", val: breakdown.fasting, max: 10 },
              ].map(b => (
                <span key={b.label} className={`text-[10px] px-1.5 py-0.5 rounded-full ${b.val >= b.max ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
                  {b.label} {b.val}/{b.max}
                </span>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
