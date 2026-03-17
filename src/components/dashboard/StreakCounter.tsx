import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { Flame } from "lucide-react";

export function StreakCounter() {
  const { user } = useAuth();
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    if (!user) return;

    const calcStreak = async () => {
      // Get last 60 days of meals to calculate streak
      const sixtyDaysAgo = new Date();
      sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
      const startStr = sixtyDaysAgo.toISOString().split("T")[0];

      const { data } = await supabase
        .from("meals")
        .select("meal_date")
        .eq("user_id", user.id)
        .gte("meal_date", startStr)
        .order("meal_date", { ascending: false });

      if (!data || data.length === 0) { setStreak(0); return; }

      // Get unique dates
      const uniqueDates = [...new Set(data.map(d => d.meal_date))].sort().reverse();

      // Count consecutive days from today
      const today = new Date();
      let count = 0;

      for (let i = 0; i < 60; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() - i);
        const dateStr = checkDate.toISOString().split("T")[0];

        if (uniqueDates.includes(dateStr)) {
          count++;
        } else if (i === 0) {
          // Today might not have entries yet, skip
          continue;
        } else {
          break;
        }
      }

      setStreak(count);
    };

    calcStreak();
  }, [user]);

  if (streak === 0) return null;

  const getStreakEmoji = () => {
    if (streak >= 30) return "👑";
    if (streak >= 14) return "⭐";
    if (streak >= 7) return "🔥";
    if (streak >= 3) return "💪";
    return "✨";
  };

  return (
    <Card className="border-accent/30 bg-accent/5">
      <CardContent className="flex items-center gap-3 p-3">
        <div className="rounded-full bg-accent/20 p-2">
          <Flame className="h-5 w-5 text-accent" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold">
            {streak} {streak === 1 ? "dia" : "dias"} consecutivos {getStreakEmoji()}
          </p>
          <p className="text-[10px] text-muted-foreground">
            {streak >= 7 ? "Incrível! Continue assim!" : "Registre refeições todo dia para manter a sequência"}
          </p>
        </div>
        <span className="text-2xl font-bold text-accent">{streak}</span>
      </CardContent>
    </Card>
  );
}
