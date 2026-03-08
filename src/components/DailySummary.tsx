import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { calculateBMR, calculateTDEE, calculateCalorieGoal } from "@/lib/calculations";
import { CheckCircle, AlertTriangle, Info } from "lucide-react";
import { MacroPieChart } from "@/components/charts/MacroPieChart";
import { ProgressRing } from "@/components/charts/ProgressRing";

interface SummaryItem { text: string; type: "good" | "warning" | "info"; }
interface Profile {
  current_weight: number | null; height_cm: number | null; age: number | null;
  sex: string | null; activity_level: string | null; main_goal: string | null;
}

export function DailySummary() {
  const { user } = useAuth();
  const [items, setItems] = useState<SummaryItem[]>([]);
  const [totals, setTotals] = useState({ cal: 0, protein: 0, carbs: 0, fat: 0, water: 0, sleep: 0, actMin: 0, actCal: 0 });
  const [goals, setGoals] = useState({ cal: 2000, water: 2500, sleep: 8, actMin: 30 });

  useEffect(() => {
    if (!user) return;
    const today = new Date().toISOString().split("T")[0];

    const generate = async () => {
      const [profileRes, logRes, mealsRes, actRes] = await Promise.all([
        supabase.from("profiles").select("current_weight, height_cm, age, sex, activity_level, main_goal").eq("id", user.id).single(),
        supabase.from("daily_logs").select("water_ml, sleep_hours").eq("user_id", user.id).eq("log_date", today).maybeSingle(),
        supabase.from("meals").select("calories, protein, carbs, fat").eq("user_id", user.id).eq("meal_date", today),
        supabase.from("activities").select("duration_minutes, calories_burned").eq("user_id", user.id).eq("activity_date", today),
      ]);

      const summary: SummaryItem[] = [];
      const profile = profileRes.data as Profile | null;
      const water = logRes.data?.water_ml || 0;
      const sleep = logRes.data?.sleep_hours || 0;
      const totalCal = mealsRes.data?.reduce((s, m) => s + (m.calories || 0), 0) || 0;
      const totalProtein = mealsRes.data?.reduce((s, m) => s + Number(m.protein || 0), 0) || 0;
      const totalCarbs = mealsRes.data?.reduce((s, m) => s + Number(m.carbs || 0), 0) || 0;
      const totalFat = mealsRes.data?.reduce((s, m) => s + Number(m.fat || 0), 0) || 0;
      const totalActMin = actRes.data?.reduce((s, a) => s + (a.duration_minutes || 0), 0) || 0;
      const totalActCal = actRes.data?.reduce((s, a) => s + (a.calories_burned || 0), 0) || 0;

      let calGoal = 2000;
      if (profile?.current_weight && profile?.height_cm && profile?.age && profile?.sex) {
        const tdee = calculateTDEE(
          calculateBMR(profile.current_weight, profile.height_cm, profile.age, profile.sex),
          profile.activity_level || "moderate"
        );
        calGoal = profile.main_goal ? calculateCalorieGoal(tdee, profile.main_goal) : tdee;
        const totalOut = tdee + totalActCal;
        if (totalCal > 0) {
          const balance = totalCal - totalOut;
          if (balance < -300) summary.push({ text: `Déficit de ${Math.abs(balance)} kcal. Bom para perda de peso.`, type: "good" });
          else if (balance > 300) summary.push({ text: `Superávit de ${balance} kcal. Atenção ao consumo.`, type: "warning" });
          else summary.push({ text: "Balanço energético equilibrado hoje.", type: "good" });
        }
      }

      const proteinGoal = profile?.current_weight ? profile.current_weight * 1.6 : 0;
      if (totalProtein > 0 && proteinGoal > 0) {
        if (totalProtein >= proteinGoal) summary.push({ text: `Proteína adequada: ${totalProtein.toFixed(0)}g`, type: "good" });
        else summary.push({ text: `Proteína: ${totalProtein.toFixed(0)}g de ~${proteinGoal.toFixed(0)}g`, type: "warning" });
      }
      if (water >= 2500) summary.push({ text: `Hidratação excelente: ${water}ml`, type: "good" });
      else if (water > 0) summary.push({ text: `Água: ${water}ml (meta 2500ml)`, type: water >= 1500 ? "info" : "warning" });
      if (totalActMin >= 30) summary.push({ text: `Dia ativo: ${totalActMin}min (${totalActCal} kcal)`, type: "good" });
      else if (totalActMin > 0) summary.push({ text: `Atividade leve: ${totalActMin}min`, type: "info" });
      else summary.push({ text: "Sem atividade registrada hoje", type: "warning" });

      setItems(summary);
      setTotals({ cal: totalCal, protein: totalProtein, carbs: totalCarbs, fat: totalFat, water, sleep, actMin: totalActMin, actCal: totalActCal });
      setGoals({ cal: calGoal, water: 2500, sleep: 8, actMin: 30 });
    };

    generate();
  }, [user]);

  if (items.length === 0 && totals.cal === 0) return null;

  const icons = { good: CheckCircle, warning: AlertTriangle, info: Info };
  const colors = { good: "text-primary", warning: "text-accent-foreground", info: "text-wellness-blue" };

  return (
    <div className="space-y-4">
      {/* Visual progress rings */}
      <Card>
        <CardContent className="p-4">
          <p className="text-xs font-semibold text-muted-foreground mb-3">📊 Progresso do dia</p>
          <div className="grid grid-cols-4 gap-2">
            <ProgressRing value={totals.cal} max={goals.cal} label="Calorias" unit="kcal" color="hsl(var(--wellness-pink))" icon="🔥" />
            <ProgressRing value={totals.water} max={goals.water} label="Água" unit="ml" color="hsl(var(--wellness-blue))" icon="💧" />
            <ProgressRing value={totals.sleep} max={goals.sleep} label="Sono" unit="h" color="hsl(var(--wellness-purple))" icon="🌙" />
            <ProgressRing value={totals.actMin} max={goals.actMin} label="Atividade" unit="min" color="hsl(var(--wellness-green))" icon="🏃" />
          </div>
        </CardContent>
      </Card>

      {/* Macro distribution */}
      {(totals.protein > 0 || totals.carbs > 0 || totals.fat > 0) && (
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-muted-foreground mb-2">Macros do dia</p>
            <MacroPieChart protein={totals.protein} carbs={totals.carbs} fat={totals.fat} />
          </CardContent>
        </Card>
      )}

      {/* Text summary */}
      <Card>
        <CardContent className="p-4 space-y-2">
          <p className="text-xs font-semibold text-muted-foreground mb-2">💡 Resumo inteligente</p>
          {items.map((item, i) => {
            const Icon = icons[item.type];
            return (
              <div key={i} className="flex items-start gap-2">
                <Icon className={`h-4 w-4 mt-0.5 flex-shrink-0 ${colors[item.type]}`} />
                <p className="text-sm">{item.text}</p>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
