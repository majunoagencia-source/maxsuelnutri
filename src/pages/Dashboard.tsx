import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Droplets, Moon, Timer, Flame, Dumbbell, TrendingDown } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface Profile {
  name: string;
  current_weight: number | null;
  goal_weight: number | null;
}

interface DayData {
  water_ml: number;
  sleep_hours: number;
  fasting_hours: number;
  weight: number | null;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [dayData, setDayData] = useState<DayData>({ water_ml: 0, sleep_hours: 0, fasting_hours: 0, weight: null });
  const [calories, setCalories] = useState(0);
  const [activityMin, setActivityMin] = useState(0);

  useEffect(() => {
    if (!user) return;
    const today = new Date().toISOString().split("T")[0];

    const fetchData = async () => {
      const [profileRes, logRes, mealsRes, actRes] = await Promise.all([
        supabase.from("profiles").select("name, current_weight, goal_weight").eq("id", user.id).single(),
        supabase.from("daily_logs").select("water_ml, sleep_hours, fasting_hours, weight").eq("user_id", user.id).eq("log_date", today).maybeSingle(),
        supabase.from("meals").select("calories").eq("user_id", user.id).eq("meal_date", today),
        supabase.from("activities").select("duration_minutes").eq("user_id", user.id).eq("activity_date", today),
      ]);

      if (profileRes.data) setProfile(profileRes.data as Profile);
      if (logRes.data) setDayData(logRes.data as DayData);
      if (mealsRes.data) setCalories(mealsRes.data.reduce((s, m) => s + (m.calories || 0), 0));
      if (actRes.data) setActivityMin(actRes.data.reduce((s, a) => s + (a.duration_minutes || 0), 0));
    };

    fetchData();
  }, [user]);

  const currentWeight = dayData.weight ?? profile?.current_weight ?? 0;
  const goalWeight = profile?.goal_weight ?? 0;
  const weightDiff = currentWeight && goalWeight ? currentWeight - goalWeight : 0;
  const weightProgress = currentWeight && goalWeight && currentWeight > goalWeight
    ? Math.max(0, Math.min(100, ((profile?.current_weight ?? currentWeight) - currentWeight) / ((profile?.current_weight ?? currentWeight) - goalWeight) * 100))
    : 0;

  const waterGoal = 2500;
  const waterPct = Math.min(100, (dayData.water_ml / waterGoal) * 100);

  const cards = [
    { icon: Droplets, label: "Água", value: `${dayData.water_ml}ml`, sub: `Meta: ${waterGoal}ml`, color: "text-wellness-blue" },
    { icon: Moon, label: "Sono", value: `${dayData.sleep_hours}h`, sub: "Meta: 8h", color: "text-wellness-purple" },
    { icon: Timer, label: "Jejum", value: `${dayData.fasting_hours}h`, sub: "", color: "text-wellness-orange" },
    { icon: Flame, label: "Calorias", value: `${calories} kcal`, sub: "", color: "text-wellness-pink" },
    { icon: Dumbbell, label: "Atividade", value: `${activityMin} min`, sub: "", color: "text-wellness-green" },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl font-bold">Olá, {profile?.name?.split(" ")[0] || "👋"}!</h1>
        <p className="text-muted-foreground">Como está seu dia hoje?</p>
      </div>

      {/* Weight progress */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <TrendingDown className="h-5 w-5 text-primary" />
              Progresso
            </CardTitle>
            <span className="text-sm text-muted-foreground">
              {currentWeight > 0 ? `${currentWeight} kg` : "—"} → {goalWeight > 0 ? `${goalWeight} kg` : "—"}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <Progress value={weightProgress} className="h-3" />
          <p className="mt-2 text-sm text-muted-foreground">
            {weightDiff > 0 ? `Faltam ${weightDiff.toFixed(1)} kg para a meta` : "Configure seu perfil para ver o progresso"}
          </p>
        </CardContent>
      </Card>

      {/* Quick stats grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((c) => (
          <Card key={c.label} className="hover:shadow-md transition-shadow">
            <CardContent className="flex flex-col items-center p-4 text-center">
              <c.icon className={`h-8 w-8 ${c.color} mb-2`} />
              <span className="text-lg font-bold">{c.value}</span>
              <span className="text-xs text-muted-foreground">{c.label}</span>
              {c.sub && <span className="text-[10px] text-muted-foreground">{c.sub}</span>}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick action */}
      <div className="flex gap-3">
        <Button asChild className="flex-1">
          <Link to="/diary">📝 Registrar no Diário</Link>
        </Button>
        <Button asChild variant="outline" className="flex-1">
          <Link to="/profile">👤 Atualizar Perfil</Link>
        </Button>
      </div>
    </div>
  );
}
