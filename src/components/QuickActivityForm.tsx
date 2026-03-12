import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { activityLabels, intensityLabels, calculateActivityCalories, calculateStepsCalories } from "@/lib/foodDatabase";
import { DeleteConfirmDialog } from "@/components/DeleteConfirmDialog";

export function QuickActivityForm({ onActivityAdded }: { onActivityAdded?: () => void }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const today = new Date().toISOString().split("T")[0];

  const [actType, setActType] = useState("walk");
  const [actMin, setActMin] = useState("");
  const [actSteps, setActSteps] = useState("");
  const [actIntensity, setActIntensity] = useState("moderate");
  const [actNotes, setActNotes] = useState("");
  const [userWeight, setUserWeight] = useState(70);
  const [activities, setActivities] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    loadActivities();
    supabase.from("profiles").select("current_weight").eq("id", user.id).single()
      .then(({ data }) => { if (data?.current_weight) setUserWeight(Number(data.current_weight)); });
  }, [user]);

  const loadActivities = async () => {
    if (!user) return;
    const { data } = await supabase.from("activities")
      .select("*").eq("user_id", user.id).eq("activity_date", today).order("created_at");
    if (data) setActivities(data);
  };

  const isSteps = actType === "steps";
  const calPreview = isSteps
    ? (actSteps ? calculateStepsCalories(parseInt(actSteps) || 0, userWeight) : 0)
    : (actMin ? calculateActivityCalories(actType, parseInt(actMin) || 0, actIntensity, userWeight) : 0);

  const addActivity = async () => {
    if (!user) return;
    setSaving(true);

    let duration = parseInt(actMin) || 0;
    let caloriesBurned = 0;
    let description = activityLabels[actType] || actType;

    if (isSteps) {
      const steps = parseInt(actSteps) || 0;
      if (!steps) { setSaving(false); return; }
      caloriesBurned = calculateStepsCalories(steps, userWeight);
      duration = Math.round(steps / 100); // rough estimate: 100 steps/min
      description = `${steps} passos`;
    } else {
      if (!duration) { setSaving(false); return; }
      caloriesBurned = calculateActivityCalories(actType, duration, actIntensity, userWeight);
    }

    const { error } = await supabase.from("activities").insert({
      user_id: user.id,
      activity_date: today,
      activity_type: actType,
      duration_minutes: duration,
      calories_burned: caloriesBurned,
    });

    setSaving(false);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Atividade registrada! 💪" });
      setActMin("");
      setActSteps("");
      setActNotes("");
      loadActivities();
      onActivityAdded?.();
    }
  };

  const deleteActivity = async (id: string) => {
    await supabase.from("activities").delete().eq("id", id);
    loadActivities();
    onActivityAdded?.();
  };

  const totalMin = activities.reduce((s, a) => s + (a.duration_minutes || 0), 0);
  const totalCal = activities.reduce((s, a) => s + (a.calories_burned || 0), 0);

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">🏃 Registrar Atividade</CardTitle>
          {totalCal > 0 && <Badge variant="secondary">{totalCal} kcal • {totalMin} min</Badge>}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <Select value={actType} onValueChange={setActType}>
            <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.entries(activityLabels).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={actIntensity} onValueChange={setActIntensity}>
            <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.entries(intensityLabels).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isSteps ? (
          <Input
            type="number"
            placeholder="Quantidade de passos"
            value={actSteps}
            onChange={e => setActSteps(e.target.value)}
            className="h-9 text-sm"
          />
        ) : (
          <Input
            type="number"
            placeholder="Duração em minutos"
            value={actMin}
            onChange={e => setActMin(e.target.value)}
            className="h-9 text-sm"
          />
        )}

        {calPreview > 0 && (
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-2 text-center">
            <span className="text-xs text-muted-foreground">Estimativa: </span>
            <span className="font-bold text-sm text-primary">{calPreview} kcal</span>
          </div>
        )}

        <Button onClick={addActivity} className="w-full" size="sm" disabled={saving || (!actMin && !actSteps)}>
          <Plus className="h-3.5 w-3.5 mr-1" /> {saving ? "Salvando..." : "Registrar"}
        </Button>

        {/* Today's activities list */}
        {activities.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <p className="text-xs font-semibold text-muted-foreground">Hoje:</p>
            {activities.map(a => (
              <div key={a.id} className="flex items-center justify-between rounded-lg bg-secondary/50 p-2 text-sm">
                <div>
                  <span className="font-medium">{activityLabels[a.activity_type] || a.activity_type}</span>
                  <span className="ml-2 text-muted-foreground">{a.duration_minutes} min</span>
                </div>
                <div className="flex items-center gap-1">
                  <Badge variant="secondary" className="text-[10px]">{a.calories_burned} kcal</Badge>
                  <DeleteConfirmDialog
                    onConfirm={() => deleteActivity(a.id)}
                    title="Excluir atividade?"
                    description={`Deseja excluir "${activityLabels[a.activity_type] || a.activity_type}"?`}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
