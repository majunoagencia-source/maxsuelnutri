import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Flame, TrendingDown, TrendingUp, Minus, ArrowRight } from "lucide-react";
import { calculateBMR, calculateTDEE, calculateCalorieGoal } from "@/lib/calculations";
import { subDays, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { CalorieGauge } from "@/components/charts/CalorieGauge";
import { MacroPieChart } from "@/components/charts/MacroPieChart";
import { ShareToFeedButton } from "@/components/ShareToFeedButton";

interface Profile {
  current_weight: number | null; height_cm: number | null; age: number | null;
  sex: string | null; activity_level: string | null; main_goal: string | null;
}

export default function EnergyBalance() {
  const { user } = useAuth();
  const today = new Date().toISOString().split("T")[0];
  const [profile, setProfile] = useState<Profile | null>(null);
  const [todayCalIn, setTodayCalIn] = useState(0);
  const [todayCalOut, setTodayCalOut] = useState(0);
  const [macros, setMacros] = useState({ protein: 0, carbs: 0, fat: 0 });
  const [weeklyData, setWeeklyData] = useState<{ date: string; label: string; calIn: number; calOut: number }[]>([]);

  const loadData = useCallback(async () => {
    if (!user) return;
    const weekAgo = subDays(new Date(), 6).toISOString().split("T")[0];
    const [profileRes, mealsRes, actRes, weekMealsRes, weekActRes] = await Promise.all([
      supabase.from("profiles").select("current_weight, height_cm, age, sex, activity_level, main_goal").eq("id", user.id).single(),
      supabase.from("meals").select("calories, protein, carbs, fat").eq("user_id", user.id).eq("meal_date", today),
      supabase.from("activities").select("calories_burned").eq("user_id", user.id).eq("activity_date", today),
      supabase.from("meals").select("meal_date, calories").eq("user_id", user.id).gte("meal_date", weekAgo),
      supabase.from("activities").select("activity_date, calories_burned").eq("user_id", user.id).gte("activity_date", weekAgo),
    ]);
    if (profileRes.data) setProfile(profileRes.data as Profile);
    const calIn = mealsRes.data?.reduce((s, m) => s + (m.calories || 0), 0) || 0;
    const calOut = actRes.data?.reduce((s, a) => s + (a.calories_burned || 0), 0) || 0;
    const protein = mealsRes.data?.reduce((s, m) => s + Number(m.protein || 0), 0) || 0;
    const carbs = mealsRes.data?.reduce((s, m) => s + Number(m.carbs || 0), 0) || 0;
    const fat = mealsRes.data?.reduce((s, m) => s + Number(m.fat || 0), 0) || 0;
    setTodayCalIn(calIn); setTodayCalOut(calOut);
    setMacros({ protein, carbs, fat });

    const weekly: typeof weeklyData = [];
    for (let i = 6; i >= 0; i--) {
      const d = subDays(new Date(), i).toISOString().split("T")[0];
      const dayCalIn = weekMealsRes.data?.filter((m) => m.meal_date === d).reduce((s, m) => s + (m.calories || 0), 0) || 0;
      const dayCalOut = weekActRes.data?.filter((a) => a.activity_date === d).reduce((s, a) => s + (a.calories_burned || 0), 0) || 0;
      weekly.push({ date: d, label: format(new Date(d + "T12:00:00"), "EEE", { locale: ptBR }), calIn: dayCalIn, calOut: dayCalOut });
    }
    setWeeklyData(weekly);
  }, [user, today]);

  useEffect(() => { loadData(); }, [loadData]);

  const tdee = profile?.current_weight && profile?.height_cm && profile?.age && profile?.sex
    ? calculateTDEE(calculateBMR(profile.current_weight, profile.height_cm, profile.age, profile.sex), profile.activity_level || "moderate")
    : 0;
  const calorieGoal = tdee > 0 && profile?.main_goal ? calculateCalorieGoal(tdee, profile.main_goal) : 0;
  const totalOut = tdee + todayCalOut;
  const balance = todayCalIn - totalOut;

  const getStatus = () => {
    if (totalOut === 0) return { label: "Configure seu perfil", icon: Minus, color: "text-muted-foreground" };
    if (balance < -200) return { label: "Déficit calórico", icon: TrendingDown, color: "text-primary" };
    if (balance > 200) return { label: "Superávit calórico", icon: TrendingUp, color: "text-destructive" };
    return { label: "Manutenção", icon: Minus, color: "text-accent-foreground" };
  };
  const status = getStatus();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">⚡ Balanço Energético</h1>
        {totalOut > 0 && (
          <ShareToFeedButton
            activityType="general"
            defaultContent={`⚡ Meu balanço energético hoje: ${todayCalIn} kcal ingeridas, ${totalOut} kcal gastas — ${status.label}`}
          />
        )}
      </div>

      {/* Visual calorie gauge */}
      <Card>
        <CardContent className="p-6">
          <div className="flex justify-center">
            <CalorieGauge consumed={todayCalIn} goal={calorieGoal || 2000} burned={todayCalOut} />
          </div>
          <div className="text-center mt-4">
            <div className={`flex items-center justify-center gap-2 ${status.color}`}>
              <status.icon className="h-5 w-5" />
              <span className="text-lg font-bold">{status.label}</span>
            </div>
            {totalOut > 0 && (
              <p className="text-sm text-muted-foreground mt-1">
                {balance > 0 ? `+${balance}` : balance} kcal
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Macro distribution */}
      {(macros.protein > 0 || macros.carbs > 0 || macros.fat > 0) && (
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-muted-foreground mb-2">Distribuição de Macros</p>
            <MacroPieChart protein={macros.protein} carbs={macros.carbs} fat={macros.fat} />
          </CardContent>
        </Card>
      )}

      {/* Breakdown */}
      {tdee > 0 && (
        <div className="grid grid-cols-3 gap-2">
          <Card>
            <CardContent className="p-3 text-center">
              <p className="text-lg font-bold">{tdee}</p>
              <p className="text-[10px] text-muted-foreground">GET basal</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 text-center">
              <p className="text-lg font-bold text-wellness-green">{todayCalOut}</p>
              <p className="text-[10px] text-muted-foreground">Exercícios</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 text-center">
              <p className="text-lg font-bold text-primary">{calorieGoal}</p>
              <p className="text-[10px] text-muted-foreground">Meta</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Weekly chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Flame className="h-4 w-4" /> Semana
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={weeklyData}>
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 10 }} width={35} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }}
                formatter={(val: number, name: string) => [`${val} kcal`, name === "calIn" ? "Ingerido" : "Gasto ativ."]} />
              {calorieGoal > 0 && <ReferenceLine y={calorieGoal} stroke="hsl(var(--primary))" strokeDasharray="4 4" label={{ value: "Meta", fontSize: 10 }} />}
              <Bar dataKey="calIn" fill="hsl(var(--wellness-pink))" radius={[4, 4, 0, 0]} name="calIn" />
              <Bar dataKey="calOut" fill="hsl(var(--wellness-green))" radius={[4, 4, 0, 0]} name="calOut" />
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-4 justify-center mt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-wellness-pink inline-block" /> Ingerido</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-wellness-green inline-block" /> Gasto exerc.</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
