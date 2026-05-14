import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Info, CheckCircle2, Target, Wallet, Clock } from "lucide-react";

export function DailySummary() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    eventsTotal: 0,
    eventsDone: 0,
    goalsTotal: 0,
    goalsDone: 0,
    revenue: 0,
    nextTask: null as any
  });

  const fetchStats = async () => {
    if (!user) return;
    const today = new Date().toISOString().split('T')[0];

    const { data: events } = await supabase
      .from("agenda_events")
      .select("*")
      .gte("start_time", today + 'T00:00:00Z')
      .lte("start_time", today + 'T23:59:59Z');

    const { data: goals } = await supabase
      .from("agenda_goals")
      .select("*")
      .eq("user_id", user.id);

    const { data: finances } = await supabase
      .from("agenda_finances")
      .select("amount")
      .eq("entry_date", today);

    const eventsDone = events?.filter(e => e.completed).length || 0;
    const goalsDone = goals?.filter(g => g.completed).length || 0;
    const revenue = finances?.reduce((acc, curr) => acc + Number(curr.amount), 0) || 0;
    
    // Simple next task logic (first non-completed event)
    const next = events?.filter(e => !e.completed).sort((a,b) => a.start_time.localeCompare(b.start_time))[0];

    setStats({
      eventsTotal: events?.length || 0,
      eventsDone,
      goalsTotal: goals?.length || 0,
      goalsDone,
      revenue,
      nextTask: next
    });
  };

  useEffect(() => {
    fetchStats();
  }, [user]);

  const progressPercent = stats.eventsTotal > 0 
    ? Math.round((stats.eventsDone / stats.eventsTotal) * 100) 
    : 0;

  return (
    <Card className="border-none shadow-sm overflow-hidden">
      <CardHeader className="pb-3 bg-primary/5">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Info className="h-4 w-4 text-primary" /> Resumo do Dia
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium">
            <span>Progresso Diário</span>
            <span>{progressPercent}%</span>
          </div>
          <Progress value={progressPercent} className="h-1.5" />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="flex flex-col items-center p-2 rounded-xl bg-secondary/30">
            <CheckCircle2 className="h-4 w-4 text-green-500 mb-1" />
            <span className="text-sm font-bold">{stats.eventsDone}/{stats.eventsTotal}</span>
            <span className="text-[9px] text-muted-foreground uppercase">Tarefas</span>
          </div>
          <div className="flex flex-col items-center p-2 rounded-xl bg-secondary/30">
            <Target className="h-4 w-4 text-orange-500 mb-1" />
            <span className="text-sm font-bold">{stats.goalsDone}/{stats.goalsTotal}</span>
            <span className="text-[9px] text-muted-foreground uppercase">Metas</span>
          </div>
          <div className="flex flex-col items-center p-2 rounded-xl bg-secondary/30">
            <Wallet className="h-4 w-4 text-blue-500 mb-1" />
            <span className="text-sm font-bold text-blue-600 truncate max-w-full">
              {new Intl.NumberFormat('pt-BR', { notation: 'compact' }).format(stats.revenue)}
            </span>
            <span className="text-[9px] text-muted-foreground uppercase">Ganhos</span>
          </div>
        </div>

        <div className="pt-2 border-t flex items-center gap-3">
          <div className="p-2 rounded-full bg-primary/10">
            <Clock className="h-3.5 w-3.5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] text-muted-foreground font-medium uppercase leading-tight">Próxima Atividade</p>
            <p className="text-xs font-semibold truncate leading-tight">
              {stats.nextTask ? stats.nextTask.title : "Nenhuma tarefa agendada"}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
