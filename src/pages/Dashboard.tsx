import { useEffect, useState, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Droplets, Moon, Timer, Flame, Dumbbell, TrendingDown, Play, Zap, History } from "lucide-react";
import { DailySummary } from "@/components/DailySummary";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { QuickMealForm } from "@/components/QuickMealForm";
import { QuickActivityForm } from "@/components/QuickActivityForm";
import { OnboardingBanner } from "@/components/OnboardingBanner";
import { DailyScoreWidget } from "@/components/dashboard/DailyScoreWidget";
import { StreakCounter } from "@/components/dashboard/StreakCounter";
import { WeeklyInsights } from "@/components/dashboard/WeeklyInsights";
import { RecipeSuggestions } from "@/components/dashboard/RecipeSuggestions";
import { useBadgeChecker } from "@/hooks/useBadgeChecker";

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

interface ActiveFasting {
  started_at: string;
  goal_hours: number;
  total_paused_seconds: number;
  status: string;
}

function getToday() {
  return new Date().toISOString().split("T")[0];
}

export default function Dashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [dayData, setDayData] = useState<DayData>({ water_ml: 0, sleep_hours: 0, fasting_hours: 0, weight: null });
  const [calories, setCalories] = useState(0);
  const [activityMin, setActivityMin] = useState(0);
  const [activeFasting, setActiveFasting] = useState<ActiveFasting | null>(null);
  const [fastingElapsed, setFastingElapsed] = useState(0);
  const [lastSleepHours, setLastSleepHours] = useState<number | null>(null);
  const todayRef = useRef(getToday());

  const fetchData = useCallback(async () => {
    if (!user) return;
    const today = getToday();
    todayRef.current = today;

    const [profileRes, logRes, mealsRes, actRes, fastRes, sleepRes] = await Promise.all([
      supabase.from("profiles").select("name, current_weight, goal_weight").eq("id", user.id).single(),
      supabase.from("daily_logs").select("water_ml, sleep_hours, fasting_hours, weight").eq("user_id", user.id).eq("log_date", today).maybeSingle(),
      supabase.from("meals").select("calories").eq("user_id", user.id).eq("meal_date", today),
      supabase.from("activities").select("duration_minutes").eq("user_id", user.id).eq("activity_date", today),
      supabase.from("fasting_sessions").select("started_at, goal_hours, total_paused_seconds, status").eq("user_id", user.id).in("status", ["active", "paused"]).order("started_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("sleep_logs").select("duration_hours").eq("user_id", user.id).eq("sleep_date", today).maybeSingle(),
    ]);

    if (profileRes.data) setProfile(profileRes.data as Profile);
    setDayData(logRes.data ? (logRes.data as DayData) : { water_ml: 0, sleep_hours: 0, fasting_hours: 0, weight: null });
    setCalories(mealsRes.data?.reduce((s, m) => s + (m.calories || 0), 0) ?? 0);
    setActivityMin(actRes.data?.reduce((s, a) => s + (a.duration_minutes || 0), 0) ?? 0);
    if (fastRes.data) setActiveFasting(fastRes.data as ActiveFasting); else setActiveFasting(null);
    setLastSleepHours(sleepRes.data ? Number(sleepRes.data.duration_hours) : null);
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Midnight detection: check every 30s if date changed
  useEffect(() => {
    const interval = setInterval(() => {
      const now = getToday();
      if (now !== todayRef.current) {
        todayRef.current = now;
        fetchData();
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Also re-fetch when app comes back to foreground
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        const now = getToday();
        if (now !== todayRef.current) {
          fetchData();
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [fetchData]);

  // Fasting timer
  useEffect(() => {
    if (!activeFasting || activeFasting.status !== "active") return;
    const update = () => {
      const started = new Date(activeFasting.started_at).getTime();
      setFastingElapsed(Math.floor((Date.now() - started) / 1000) - activeFasting.total_paused_seconds);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [activeFasting]);

  const currentWeight = dayData.weight ?? profile?.current_weight ?? 0;
  const goalWeight = profile?.goal_weight ?? 0;
  const weightDiff = currentWeight && goalWeight ? currentWeight - goalWeight : 0;
  const startWeight = profile?.current_weight ?? currentWeight;
  const weightProgress = (() => {
    if (!currentWeight || !goalWeight || !startWeight) return 0;
    if (startWeight === goalWeight) return 100;
    const totalChange = Math.abs(startWeight - goalWeight);
    const currentChange = Math.abs(startWeight - currentWeight);
    const isCorrectDirection = (goalWeight < startWeight && currentWeight <= startWeight) ||
                               (goalWeight > startWeight && currentWeight >= startWeight);
    if (!isCorrectDirection) return 0;
    return Math.max(0, Math.min(100, (currentChange / totalChange) * 100));
  })();

  const waterGoal = 2500;
  const waterPct = Math.min(100, (dayData.water_ml / waterGoal) * 100);

  const fastingPct = activeFasting ? Math.min(100, (fastingElapsed / (activeFasting.goal_hours * 3600)) * 100) : 0;
  const formatFastingTime = () => {
    if (!activeFasting) return "—";
    const h = Math.floor(fastingElapsed / 3600);
    const m = Math.floor((fastingElapsed % 3600) / 60);
    return `${h}h${m.toString().padStart(2, "0")}m`;
  };

  const cards = [
    { icon: Droplets, label: "Água", value: `${dayData.water_ml}ml`, sub: `${waterPct.toFixed(0)}%`, color: "text-wellness-blue", to: "/hydration" },
    { icon: Moon, label: "Sono", value: lastSleepHours !== null ? `${lastSleepHours.toFixed(1)}h` : "—", sub: "hoje", color: "text-wellness-purple", to: "/sleep" },
    { icon: Timer, label: "Jejum", value: activeFasting ? formatFastingTime() : "—", sub: activeFasting ? `${fastingPct.toFixed(0)}%` : "Inativo", color: "text-wellness-orange", to: "/fasting" },
    { icon: Flame, label: "Calorias", value: `${calories} kcal`, sub: "consumidas", color: "text-wellness-pink", to: "/diary" },
    { icon: Dumbbell, label: "Atividade", value: `${activityMin} min`, sub: "exercício", color: "text-wellness-green", to: "/diary" },
  ];

  // Auto-check badges
  useBadgeChecker();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Olá, {profile?.name?.split(" ")[0] || "👋"}!</h1>
          <p className="text-muted-foreground text-sm">Resumo de hoje</p>
        </div>
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link to="/diary"><History className="h-4 w-4" /> Histórico</Link>
        </Button>
      </div>

      <OnboardingBanner />

      {/* Daily Score */}
      <DailyScoreWidget />

      {/* Streak */}
      <StreakCounter />

      {/* Weight progress */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <TrendingDown className="h-5 w-5 text-primary" /> Progresso
            </CardTitle>
            <span className="text-sm text-muted-foreground">
              {currentWeight > 0 ? `${currentWeight} kg` : "—"} → {goalWeight > 0 ? `${goalWeight} kg` : "—"}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <Progress value={weightProgress} className="h-3" />
          <p className="mt-2 text-sm text-muted-foreground">
            {weightDiff > 0
              ? `Faltam ${weightDiff.toFixed(1)} kg para a meta`
              : weightDiff < 0
              ? `Faltam ${Math.abs(weightDiff).toFixed(1)} kg para a meta de ganho`
              : currentWeight && goalWeight
              ? "🎉 Meta atingida!"
              : "Configure seu perfil para ver o progresso"}
          </p>
        </CardContent>
      </Card>

      {/* Active fasting banner */}
      {activeFasting && (
        <Link to="/fasting">
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-primary/20 p-2">
                  {activeFasting.status === "active" ? <Play className="h-5 w-5 text-primary" /> : <Timer className="h-5 w-5 text-primary" />}
                </div>
                <div>
                  <p className="text-sm font-semibold">Jejum em andamento</p>
                  <p className="text-xs text-muted-foreground">Meta: {activeFasting.goal_hours}h</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-primary">{formatFastingTime()}</p>
                <Progress value={fastingPct} className="h-1.5 w-24" />
              </div>
            </CardContent>
          </Card>
        </Link>
      )}

      {/* Quick stats grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((c) => (
          <Link key={c.label} to={c.to}>
            <Card className="hover:shadow-md transition-shadow h-full">
              <CardContent className="flex flex-col items-center p-4 text-center">
                <c.icon className={`h-8 w-8 ${c.color} mb-2`} />
                <span className="text-lg font-bold">{c.value}</span>
                <span className="text-xs text-muted-foreground">{c.label}</span>
                {c.sub && <span className="text-[10px] text-muted-foreground">{c.sub}</span>}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Quick Meal Form */}
      <QuickMealForm onMealAdded={fetchData} />

      {/* Quick Activity Form */}
      <QuickActivityForm onActivityAdded={fetchData} />

      {/* Daily summary */}
      <DailySummary />

      {/* Weekly Insights */}
      <WeeklyInsights />

      {/* Recipe Suggestions */}
      <RecipeSuggestions />

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Button asChild variant="outline" className="h-auto py-3 flex-col">
          <Link to="/nutrition">🍎 Alimentação</Link>
        </Button>
        <Button asChild variant="outline" className="h-auto py-3 flex-col">
          <Link to="/energy-balance">⚡ Balanço</Link>
        </Button>
        <Button asChild variant="outline" className="h-auto py-3 flex-col">
          <Link to="/fasting">🕐 Jejum</Link>
        </Button>
        <Button asChild variant="outline" className="h-auto py-3 flex-col">
          <Link to="/hydration">💧 Água</Link>
        </Button>
        <Button asChild variant="outline" className="h-auto py-3 flex-col">
          <Link to="/workout">🏃 Treino</Link>
        </Button>
        <Button asChild variant="outline" className="h-auto py-3 flex-col">
          <Link to="/sleep">🌙 Sono</Link>
        </Button>
        <Button asChild variant="outline" className="h-auto py-3 flex-col">
          <Link to="/recipes">🍽️ Receitas</Link>
        </Button>
        <Button asChild variant="outline" className="h-auto py-3 flex-col">
          <Link to="/diary">📝 Diário</Link>
        </Button>
        <Button asChild variant="outline" className="h-auto py-3 flex-col">
          <Link to="/courses">📚 Aulas</Link>
        </Button>
      </div>
    </div>
  );
}
