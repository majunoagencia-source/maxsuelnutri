import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Trophy, Medal, Award } from "lucide-react";

interface RankedUser {
  user_id: string;
  name: string;
  avatar_url: string | null;
  meal_count: number;
  activity_count: number;
  total_score: number;
}

export function WeeklyRanking() {
  const { user } = useAuth();
  const [ranking, setRanking] = useState<RankedUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const now = new Date();
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      const startStr = startOfWeek.toISOString().split("T")[0];

      // Get all meals this week
      const { data: meals } = await supabase
        .from("meals")
        .select("user_id")
        .gte("meal_date", startStr);

      // Get all activities this week
      const { data: activities } = await supabase
        .from("activities")
        .select("user_id")
        .gte("activity_date", startStr);

      // Count per user
      const userScores = new Map<string, { meals: number; activities: number }>();
      
      (meals || []).forEach(m => {
        const s = userScores.get(m.user_id) || { meals: 0, activities: 0 };
        s.meals++;
        userScores.set(m.user_id, s);
      });

      (activities || []).forEach(a => {
        const s = userScores.get(a.user_id) || { meals: 0, activities: 0 };
        s.activities++;
        userScores.set(a.user_id, s);
      });

      if (userScores.size === 0) { setLoading(false); return; }

      // Get profiles
      const userIds = [...userScores.keys()];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, name, avatar_url, community_visibility")
        .in("id", userIds);

      const profileMap = new Map((profiles || []).map(p => [p.id, p]));

      const ranked: RankedUser[] = userIds
        .map(uid => {
          const profile = profileMap.get(uid);
          if (!profile || profile.community_visibility === "private") return null;
          const scores = userScores.get(uid)!;
          return {
            user_id: uid,
            name: profile.name || "Usuário",
            avatar_url: profile.avatar_url,
            meal_count: scores.meals,
            activity_count: scores.activities,
            total_score: scores.meals * 2 + scores.activities * 3,
          };
        })
        .filter(Boolean)
        .sort((a, b) => b!.total_score - a!.total_score)
        .slice(0, 10) as RankedUser[];

      setRanking(ranked);
      setLoading(false);
    };

    load();
  }, []);

  if (loading) return <div className="text-center text-sm text-muted-foreground py-4">Carregando ranking...</div>;
  if (ranking.length === 0) return null;

  const medalIcons = [
    <Trophy className="h-5 w-5 text-accent" />,
    <Medal className="h-5 w-5 text-muted-foreground" />,
    <Award className="h-5 w-5 text-wellness-orange" />,
  ];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Trophy className="h-5 w-5 text-accent" /> Ranking Semanal
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {ranking.map((r, i) => {
          const isMe = r.user_id === user?.id;
          return (
            <div key={r.user_id} className={`flex items-center gap-3 p-2 rounded-lg ${isMe ? "bg-primary/10 border border-primary/20" : ""}`}>
              <div className="w-6 flex justify-center">
                {i < 3 ? medalIcons[i] : <span className="text-xs font-bold text-muted-foreground">{i + 1}º</span>}
              </div>
              <Avatar className="h-8 w-8">
                <AvatarImage src={r.avatar_url || undefined} />
                <AvatarFallback className="text-xs">{r.name.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{r.name} {isMe && "(você)"}</p>
                <p className="text-[10px] text-muted-foreground">
                  {r.meal_count} refeições · {r.activity_count} atividades
                </p>
              </div>
              <span className="text-sm font-bold text-primary">{r.total_score} pts</span>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
