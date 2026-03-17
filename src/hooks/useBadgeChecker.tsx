import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface BadgeDef {
  name: string;
  icon: string;
  description: string;
  check: (userId: string) => Promise<boolean>;
}

const BADGE_DEFINITIONS: BadgeDef[] = [
  {
    name: "Primeiro Passo",
    icon: "🎯",
    description: "Registrou sua primeira refeição",
    check: async (userId) => {
      const { count } = await supabase.from("meals").select("id", { count: "exact", head: true }).eq("user_id", userId);
      return (count || 0) >= 1;
    },
  },
  {
    name: "Hidratado",
    icon: "💧",
    description: "Atingiu meta de água 5 vezes",
    check: async (userId) => {
      const { data } = await supabase.from("daily_logs").select("water_ml").eq("user_id", userId).gte("water_ml", 2500);
      return (data?.length || 0) >= 5;
    },
  },
  {
    name: "Dorminhoco Saudável",
    icon: "😴",
    description: "Registrou 7+ horas de sono 7 vezes",
    check: async (userId) => {
      const { data } = await supabase.from("sleep_logs").select("duration_hours").eq("user_id", userId).gte("duration_hours", 7);
      return (data?.length || 0) >= 7;
    },
  },
  {
    name: "Guerreiro do Jejum",
    icon: "⏱️",
    description: "Completou 5 sessões de jejum",
    check: async (userId) => {
      const { count } = await supabase.from("fasting_sessions").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("status", "completed");
      return (count || 0) >= 5;
    },
  },
  {
    name: "Atleta",
    icon: "🏋️",
    description: "Completou 10 treinos",
    check: async (userId) => {
      const { count } = await supabase.from("workout_sessions").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("status", "completed");
      return (count || 0) >= 10;
    },
  },
  {
    name: "Chef Master",
    icon: "👨‍🍳",
    description: "Registrou 50 refeições",
    check: async (userId) => {
      const { count } = await supabase.from("meals").select("id", { count: "exact", head: true }).eq("user_id", userId);
      return (count || 0) >= 50;
    },
  },
  {
    name: "Social Butterfly",
    icon: "🦋",
    description: "Publicou 5 posts na comunidade",
    check: async (userId) => {
      const { count } = await supabase.from("community_posts").select("id", { count: "exact", head: true }).eq("user_id", userId);
      return (count || 0) >= 5;
    },
  },
  {
    name: "Consistência 7",
    icon: "🔥",
    description: "Registrou refeições 7 dias seguidos",
    check: async (userId) => {
      const { data } = await supabase.from("meals").select("meal_date").eq("user_id", userId).order("meal_date", { ascending: false }).limit(100);
      if (!data || data.length === 0) return false;
      const dates = [...new Set(data.map(d => d.meal_date))].sort().reverse();
      let maxStreak = 1;
      let current = 1;
      for (let i = 1; i < dates.length; i++) {
        const prev = new Date(dates[i - 1] + "T00:00:00");
        const curr = new Date(dates[i] + "T00:00:00");
        const diffDays = (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24);
        if (diffDays === 1) {
          current++;
          maxStreak = Math.max(maxStreak, current);
        } else {
          current = 1;
        }
      }
      return maxStreak >= 7;
    },
  },
  {
    name: "Consistência 30",
    icon: "👑",
    description: "Registrou refeições 30 dias seguidos",
    check: async (userId) => {
      const { data } = await supabase.from("meals").select("meal_date").eq("user_id", userId).order("meal_date", { ascending: false }).limit(300);
      if (!data || data.length === 0) return false;
      const dates = [...new Set(data.map(d => d.meal_date))].sort().reverse();
      let maxStreak = 1;
      let current = 1;
      for (let i = 1; i < dates.length; i++) {
        const prev = new Date(dates[i - 1] + "T00:00:00");
        const curr = new Date(dates[i] + "T00:00:00");
        const diffDays = (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24);
        if (diffDays === 1) {
          current++;
          maxStreak = Math.max(maxStreak, current);
        } else {
          current = 1;
        }
      }
      return maxStreak >= 30;
    },
  },
];

export function useBadgeChecker() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    const checkBadges = async () => {
      // Get already earned badges
      const { data: existing } = await supabase
        .from("user_badges")
        .select("badge_name")
        .eq("user_id", user.id);

      const earnedNames = new Set((existing || []).map(b => b.badge_name));

      for (const badge of BADGE_DEFINITIONS) {
        if (earnedNames.has(badge.name)) continue;

        try {
          const earned = await badge.check(user.id);
          if (earned) {
            await supabase.from("user_badges").insert({
              user_id: user.id,
              badge_name: badge.name,
              badge_icon: badge.icon,
              badge_description: badge.description,
            });
          }
        } catch {
          // Silently continue
        }
      }
    };

    // Check badges after a short delay to not block UI
    const timeout = setTimeout(checkBadges, 3000);
    return () => clearTimeout(timeout);
  }, [user]);
}
