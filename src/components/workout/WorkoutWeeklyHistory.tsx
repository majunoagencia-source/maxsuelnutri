import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Flame, Clock, Trophy, Calendar } from "lucide-react";
import { INTENSITY_LABELS, formatDurationShort, WorkoutIntensity } from "@/lib/workoutCalories";

interface WorkoutSession {
  id: string;
  workout_date: string;
  workout_type: string;
  total_duration_seconds: number;
  total_calories: number;
  notes: string | null;
  photo_url: string | null;
  created_at: string;
}

const DAY_NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function WorkoutWeeklyHistory() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay()); // Sunday
    startOfWeek.setHours(0, 0, 0, 0);
    const startStr = startOfWeek.toISOString().split('T')[0];

    supabase.from("workout_sessions")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "completed")
      .gte("workout_date", startStr)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setSessions((data as WorkoutSession[]) || []);
        setLoading(false);
      });
  }, [user]);

  const totalMin = Math.round(sessions.reduce((s, a) => s + a.total_duration_seconds, 0) / 60);
  const totalCal = sessions.reduce((s, a) => s + a.total_calories, 0);
  const avgCal = sessions.length ? Math.round(totalCal / sessions.length) : 0;

  // Days with activity
  const activeDays = new Set(sessions.map(s => new Date(s.workout_date).getDay()));

  if (loading) return <div className="text-center text-muted-foreground text-sm py-8">Carregando...</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold flex items-center gap-2">
        <Calendar className="h-5 w-5 text-primary" /> Resumo Semanal
      </h2>

      {/* Weekly stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-3 text-center">
            <Trophy className="h-5 w-5 mx-auto mb-1 text-primary" />
            <div className="text-lg font-bold">{sessions.length}</div>
            <div className="text-[10px] text-muted-foreground">Atividades</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <Clock className="h-5 w-5 mx-auto mb-1 text-wellness-blue" />
            <div className="text-lg font-bold">{totalMin}</div>
            <div className="text-[10px] text-muted-foreground">Minutos</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <Flame className="h-5 w-5 mx-auto mb-1 text-destructive" />
            <div className="text-lg font-bold">{totalCal}</div>
            <div className="text-[10px] text-muted-foreground">kcal total</div>
          </CardContent>
        </Card>
      </div>

      {/* Days of week */}
      <Card>
        <CardContent className="p-4">
          <div className="flex justify-between">
            {DAY_NAMES.map((day, i) => (
              <div key={i} className="text-center">
                <div className="text-[10px] text-muted-foreground mb-1">{day}</div>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                  activeDays.has(i) ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
                }`}>
                  {activeDays.has(i) ? '✓' : '—'}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Average */}
      {sessions.length > 0 && (
        <div className="text-center text-sm text-muted-foreground">
          Média: <span className="font-semibold text-foreground">{avgCal} kcal</span> por atividade
        </div>
      )}

      {/* Session list */}
      <div className="space-y-2">
        {sessions.length === 0 ? (
          <p className="text-center text-muted-foreground text-sm py-6">Nenhuma atividade nesta semana ainda. Bora treinar! 💪</p>
        ) : (
          sessions.map(s => (
            <Card key={s.id}>
              <CardContent className="p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {s.photo_url && (
                    <img src={s.photo_url} alt="" className="w-10 h-10 rounded-lg object-cover" />
                  )}
                  <div>
                    <div className="font-medium text-sm">
                      {INTENSITY_LABELS[s.workout_type as WorkoutIntensity] || s.workout_type}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(s.workout_date + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold">{s.total_calories} kcal</div>
                  <div className="text-xs text-muted-foreground">{formatDurationShort(s.total_duration_seconds)}</div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
