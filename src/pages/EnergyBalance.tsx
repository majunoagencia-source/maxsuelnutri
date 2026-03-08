import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Flame, TrendingDown, TrendingUp, Minus, ArrowRight } from "lucide-react";
import { calculateBMR, calculateTDEE, calculateCalorieGoal } from "@/lib/calculations";
import { subDays, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";

interface Profile {
  current_weight: number | null;
  height_cm: number | null;
  age: number | null;
  sex: string | null;
  activity_level: string | null;
  main_goal: string | null;
}

export default function EnergyBalance() {
  const { user } = useAuth();
  const today = new Date().toISOString().split("T")[0];
  const [profile, setProfile] = useState<Profile | null>(null);
  const [todayCalIn, setTodayCalIn] = useState(0);
  const [todayCalOut, setTodayCalOut] = useState(0);
  const [weeklyData, setWeeklyData] = useState<{ date: string; label: string; calIn: number; calOut: number }[]>([]);

  const loadData = useCallback(async () => {
    if (!user) return;
    const weekAgo = subDays(new Date(), 6).toISOString().split("T")[0];

    const [profileRes, mealsRes, actRes, weekMealsRes, weekActRes] = await Promise.all([
      supabase.from("profiles").select("current_weight, height_cm, age, sex, activity_level, main_goal").eq("id", user.id).single(),
      supabase.from("meals").select("calories").eq("user_id", user.id).eq("meal_date", today),
      supabase.from("activities").select("calories_burned").eq("user_id", user.id).eq("activity_date", today),
      supabase.from("meals").select("meal_date, calories").eq("user_id", user.id).gte("meal_date", weekAgo),
      supabase.from("activities").select("activity_date, calories_burned").eq("user_id", user.id).gte("activity_date", weekAgo),
    ]);

    if (profileRes.data) setProfile(profileRes.data as Profile);
    const calIn = mealsRes.data?.reduce((s, m) => s + (m.calories || 0), 0) || 0;
    const calOut = actRes.data?.reduce((s, a) => s + (a.calories_burned || 0), 0) || 0;
    setTodayCalIn(calIn);
    setTodayCalOut(calOut);

    // Build weekly
    const weekly: { date: string; label: string; calIn: number; calOut: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = subDays(new Date(), i).toISOString().split("T")[0];
      const dayCalIn = weekMealsRes.data?.filter((m) => m.meal_date === d).reduce((s, m) => s + (m.calories || 0), 0) || 0;
      const dayCalOut = weekActRes.data?.filter((a) => a.activity_date === d).reduce((s, a) => s + (a.calories_burned || 0), 0) || 0;
      weekly.push({ date: d, label: format(new Date(d + "T12:00:00"), "EEE", { locale: ptBR }), calIn: dayCalIn, calOut: dayCalOut });
    }
    setWeeklyData(weekly);
  }, [user, today]);

  useEffect(() => { loadData(); }, [loadData]);

  // Calculate TDEE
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
      <h1 className="text-2xl font-bold">⚡ Balanço Energético</h1>

      {/* Today's balance */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center justify-center gap-4">
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Ingerido</p>
              <p className="text-2xl font-bold text-wellness-pink">{todayCalIn}</p>
              <p className="text-[10px] text-muted-foreground">kcal</p>
            </div>
            <ArrowRight className="h-5 w-5 text-muted-foreground" />
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Gasto total</p>
              <p className="text-2xl font-bold text-wellness-green">{totalOut}</p>
              <p className="text-[10px] text-muted-foreground">kcal</p>
            </div>
          </div>

          <div className="text-center">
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

          {calorieGoal > 0 && (
            <div>
              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                <span>Meta: {calorieGoal} kcal</span>
                <span>{Math.round((todayCalIn / calorieGoal) * 100)}%</span>
              </div>
              <Progress value={Math.min(100, (todayCalIn / calorieGoal) * 100)} className="h-3" />
            </div>
          )}

          {tdee > 0 && (
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-lg bg-secondary p-2">
                <p className="font-bold">{tdee}</p>
                <p className="text-muted-foreground">GET basal</p>
              </div>
              <div className="rounded-lg bg-secondary p-2">
                <p className="font-bold">{todayCalOut}</p>
                <p className="text-muted-foreground">Exercícios</p>
              </div>
              <div className="rounded-lg bg-secondary p-2">
                <p className="font-bold">{calorieGoal}</p>
                <p className="text-muted-foreground">Meta</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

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
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 8 }}
                formatter={(val: number, name: string) => [
                  `${val} kcal`,
                  name === "calIn" ? "Ingerido" : "Gasto ativ.",
                ]}
              />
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
