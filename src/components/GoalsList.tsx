import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useAgenda } from "@/hooks/useAgenda";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Target, Plus, Calendar, Tag } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export function GoalsList() {
  const { user } = useAuth();
  const { tags } = useAgenda();
  const [goals, setGoals] = useState<any[]>([]);
  const [newGoal, setNewGoal] = useState({ title: "", deadline: "", tag_id: "" });

  const fetchGoals = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("agenda_goals")
      .select(`
        *,
        agenda_tags (name, color)
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setGoals(data || []);
  };

  useEffect(() => {
    fetchGoals();
  }, [user]);

  const addGoal = async () => {
    if (!newGoal.title) return;
    const { error } = await supabase
      .from("agenda_goals")
      .insert({
        user_id: user?.id,
        title: newGoal.title,
        deadline: newGoal.deadline || null,
        tag_id: newGoal.tag_id || null
      });
    
    if (error) {
      toast.error("Erro ao adicionar meta");
    } else {
      setNewGoal({ title: "", deadline: "", tag_id: "" });
      fetchGoals();
      toast.success("Meta adicionada!");
    }
  };

  const toggleGoal = async (id: string, completed: boolean) => {
    const { error } = await supabase
      .from("agenda_goals")
      .update({ completed: !completed })
      .eq("id", id);
    if (!error) fetchGoals();
  };

  return (
    <Card className="border-none shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-bold flex items-center gap-2">
          <Target className="h-5 w-5 text-orange-500" /> Minhas Metas
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2 border-b pb-4 mb-4">
          <Input 
            placeholder="Qual sua meta?" 
            value={newGoal.title}
            onChange={(e) => setNewGoal({...newGoal, title: e.target.value})}
            className="h-9 text-sm"
          />
          <div className="flex gap-2">
            <Select onValueChange={(val) => setNewGoal({...newGoal, tag_id: val})} value={newGoal.tag_id}>
              <SelectTrigger className="h-8 text-xs flex-1">
                <Tag className="h-3 w-3 mr-1" />
                <SelectValue placeholder="Tag" />
              </SelectTrigger>
              <SelectContent>
                {tags.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input 
              type="date"
              value={newGoal.deadline}
              onChange={(e) => setNewGoal({...newGoal, deadline: e.target.value})}
              className="h-8 text-xs flex-1"
            />
            <Button size="icon" className="h-8 w-8 shrink-0" onClick={addGoal}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          {goals.length === 0 ? (
            <p className="text-center text-muted-foreground text-sm py-4 italic">Nenhuma meta ainda...</p>
          ) : (
            goals.map((goal) => (
              <div key={goal.id} className="flex items-start gap-3 p-3 rounded-xl border bg-card/50 transition-all hover:shadow-sm group">
                <Checkbox 
                  checked={goal.completed} 
                  onCheckedChange={() => toggleGoal(goal.id, goal.completed)} 
                  className="mt-0.5"
                />
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${goal.completed ? "line-through text-muted-foreground" : ""}`}>
                    {goal.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    {goal.agenda_tags && (
                      <span className="inline-flex items-center text-[10px] font-medium px-1.5 py-0.5 rounded-full border" style={{ color: goal.agenda_tags.color, borderColor: `${goal.agenda_tags.color}30`, backgroundColor: `${goal.agenda_tags.color}10` }}>
                        {goal.agenda_tags.name}
                      </span>
                    )}
                    {goal.deadline && (
                      <span className="inline-flex items-center text-[10px] text-muted-foreground">
                        <Calendar className="h-2.5 w-2.5 mr-1" />
                        {new Date(goal.deadline).toLocaleDateString('pt-BR')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
