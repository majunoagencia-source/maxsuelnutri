import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { calculateBMR, calculateTDEE } from "@/lib/calculations";
import { CheckCircle, AlertTriangle, Info } from "lucide-react";

interface SummaryItem {
  text: string;
  type: "good" | "warning" | "info";
}

interface Profile {
  current_weight: number | null;
  height_cm: number | null;
  age: number | null;
  sex: string | null;
  activity_level: string | null;
  main_goal: string | null;
}

export function DailySummary() {
  const { user } = useAuth();
  const [items, setItems] = useState<SummaryItem[]>([]);

  useEffect(() => {
    if (!user) return;
    const today = new Date().toISOString().split("T")[0];

    const generate = async () => {
      const [profileRes, logRes, mealsRes, actRes] = await Promise.all([
        supabase.from("profiles").select("current_weight, height_cm, age, sex, activity_level, main_goal").eq("id", user.id).single(),
        supabase.from("daily_logs").select("water_ml, sleep_hours").eq("user_id", user.id).eq("log_date", today).maybeSingle(),
        supabase.from("meals").select("calories, protein").eq("user_id", user.id).eq("meal_date", today),
        supabase.from("activities").select("duration_minutes, calories_burned").eq("user_id", user.id).eq("activity_date", today),
      ]);

      const summary: SummaryItem[] = [];
      const profile = profileRes.data as Profile | null;
      const water = logRes.data?.water_ml || 0;
      const sleep = logRes.data?.sleep_hours || 0;
      const totalCal = mealsRes.data?.reduce((s, m) => s + (m.calories || 0), 0) || 0;
      const totalProtein = mealsRes.data?.reduce((s, m) => s + Number(m.protein || 0), 0) || 0;
      const totalActMin = actRes.data?.reduce((s, a) => s + (a.duration_minutes || 0), 0) || 0;
      const totalActCal = actRes.data?.reduce((s, a) => s + (a.calories_burned || 0), 0) || 0;

      // Protein
      const proteinGoal = profile?.current_weight ? profile.current_weight * 1.6 : 0;
      if (totalProtein > 0 && proteinGoal > 0) {
        if (totalProtein >= proteinGoal) {
          summary.push({ text: `Proteína adequada: ${totalProtein.toFixed(0)}g (meta ~${proteinGoal.toFixed(0)}g).`, type: "good" });
        } else {
          summary.push({ text: `Proteína insuficiente: ${totalProtein.toFixed(0)}g de ~${proteinGoal.toFixed(0)}g recomendados.`, type: "warning" });
        }
      }

      // Water
      if (water >= 2500) {
        summary.push({ text: `Hidratação excelente: ${water}ml consumidos.`, type: "good" });
      } else if (water >= 1500) {
        summary.push({ text: `Hidratação razoável: ${water}ml. Tente chegar a 2500ml.`, type: "info" });
      } else if (water > 0) {
        summary.push({ text: `Hidratação baixa: apenas ${water}ml. Beba mais água!`, type: "warning" });
      }

      // Activity
      if (totalActMin >= 30) {
        summary.push({ text: `Dia ativo: ${totalActMin} min de exercício (${totalActCal} kcal queimadas).`, type: "good" });
      } else if (totalActMin > 0) {
        summary.push({ text: `Dia leve: apenas ${totalActMin} min de atividade.`, type: "info" });
      } else {
        summary.push({ text: "Dia sedentário. Tente se movimentar um pouco!", type: "warning" });
      }

      // Energy balance
      if (profile?.current_weight && profile?.height_cm && profile?.age && profile?.sex) {
        const tdee = calculateTDEE(
          calculateBMR(profile.current_weight, profile.height_cm, profile.age, profile.sex),
          profile.activity_level || "moderate"
        );
        const totalOut = tdee + totalActCal;
        if (totalCal > 0) {
          const balance = totalCal - totalOut;
          if (balance < -300) {
            summary.push({ text: `Déficit de ${Math.abs(balance)} kcal. Bom para perda de peso.`, type: "good" });
          } else if (balance > 300) {
            summary.push({ text: `Superávit de ${balance} kcal. Atenção ao consumo.`, type: "warning" });
          } else {
            summary.push({ text: "Balanço energético equilibrado hoje.", type: "good" });
          }
        }
      }

      setItems(summary);
    };

    generate();
  }, [user]);

  if (items.length === 0) return null;

  const icons = { good: CheckCircle, warning: AlertTriangle, info: Info };
  const colors = { good: "text-primary", warning: "text-accent-foreground", info: "text-wellness-blue" };

  return (
    <Card>
      <CardContent className="p-4 space-y-2">
        <p className="text-xs font-semibold text-muted-foreground mb-2">📊 Resumo do dia</p>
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
  );
}
