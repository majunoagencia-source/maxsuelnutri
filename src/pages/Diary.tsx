import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Droplets, Moon, Timer, Scale, Plus, Trash2 } from "lucide-react";

export default function Diary() {
  const { user } = useAuth();
  const { toast } = useToast();
  const today = new Date().toISOString().split("T")[0];

  // Daily log
  const [waterMl, setWaterMl] = useState(0);
  const [sleepHours, setSleepHours] = useState(0);
  const [fastingHours, setFastingHours] = useState(0);
  const [weight, setWeight] = useState<string>("");
  const [notes, setNotes] = useState("");

  // Meals
  const [meals, setMeals] = useState<any[]>([]);
  const [mealType, setMealType] = useState("breakfast");
  const [mealDesc, setMealDesc] = useState("");
  const [mealCal, setMealCal] = useState("");

  // Activities
  const [activities, setActivities] = useState<any[]>([]);
  const [actType, setActType] = useState("walk");
  const [actMin, setActMin] = useState("");
  const [actCal, setActCal] = useState("");

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    const [logRes, mealsRes, actRes] = await Promise.all([
      supabase.from("daily_logs").select("*").eq("user_id", user.id).eq("log_date", today).maybeSingle(),
      supabase.from("meals").select("*").eq("user_id", user.id).eq("meal_date", today).order("created_at"),
      supabase.from("activities").select("*").eq("user_id", user.id).eq("activity_date", today).order("created_at"),
    ]);

    if (logRes.data) {
      setWaterMl(logRes.data.water_ml || 0);
      setSleepHours(logRes.data.sleep_hours || 0);
      setFastingHours(logRes.data.fasting_hours || 0);
      setWeight(logRes.data.weight?.toString() || "");
      setNotes(logRes.data.notes || "");
    }
    if (mealsRes.data) setMeals(mealsRes.data);
    if (actRes.data) setActivities(actRes.data);
  };

  const saveDailyLog = async () => {
    if (!user) return;
    setSaving(true);
    const payload = {
      user_id: user.id,
      log_date: today,
      water_ml: waterMl,
      sleep_hours: sleepHours,
      fasting_hours: fastingHours,
      weight: weight ? parseFloat(weight) : null,
      notes,
    };

    const { error } = await supabase.from("daily_logs").upsert(payload, { onConflict: "user_id,log_date" });
    if (error) {
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Diário salvo! ✅" });
    }
    setSaving(false);
  };

  const addMeal = async () => {
    if (!user || !mealDesc) return;
    const { error } = await supabase.from("meals").insert({
      user_id: user.id,
      meal_date: today,
      meal_type: mealType,
      description: mealDesc,
      calories: mealCal ? parseInt(mealCal) : 0,
    });
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      setMealDesc("");
      setMealCal("");
      loadData();
    }
  };

  const deleteMeal = async (id: string) => {
    await supabase.from("meals").delete().eq("id", id);
    loadData();
  };

  const addActivity = async () => {
    if (!user || !actMin) return;
    const { error } = await supabase.from("activities").insert({
      user_id: user.id,
      activity_date: today,
      activity_type: actType,
      duration_minutes: parseInt(actMin),
      calories_burned: actCal ? parseInt(actCal) : 0,
    });
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      setActMin("");
      setActCal("");
      loadData();
    }
  };

  const deleteActivity = async (id: string) => {
    await supabase.from("activities").delete().eq("id", id);
    loadData();
  };

  const mealLabels: Record<string, string> = {
    breakfast: "Café da manhã",
    lunch: "Almoço",
    dinner: "Jantar",
    snack: "Lanche",
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">📝 Diário de Hoje</h1>

      {/* Quick metrics */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Registros Rápidos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1 text-sm font-medium mb-1">
                <Droplets className="h-4 w-4 text-wellness-blue" /> Água (ml)
              </label>
              <div className="flex gap-2">
                <Input type="number" value={waterMl} onChange={(e) => setWaterMl(Number(e.target.value))} />
                <Button size="sm" variant="outline" onClick={() => setWaterMl((w) => w + 250)}>+250</Button>
              </div>
            </div>
            <div>
              <label className="flex items-center gap-1 text-sm font-medium mb-1">
                <Moon className="h-4 w-4 text-wellness-purple" /> Sono (h)
              </label>
              <Input type="number" step="0.5" value={sleepHours} onChange={(e) => setSleepHours(Number(e.target.value))} />
            </div>
            <div>
              <label className="flex items-center gap-1 text-sm font-medium mb-1">
                <Timer className="h-4 w-4 text-wellness-orange" /> Jejum (h)
              </label>
              <Input type="number" step="0.5" value={fastingHours} onChange={(e) => setFastingHours(Number(e.target.value))} />
            </div>
            <div>
              <label className="flex items-center gap-1 text-sm font-medium mb-1">
                <Scale className="h-4 w-4 text-primary" /> Peso (kg)
              </label>
              <Input type="number" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="0.0" />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Observações do dia</label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Como foi seu dia?" rows={2} />
          </div>
          <Button onClick={saveDailyLog} disabled={saving} className="w-full">
            {saving ? "Salvando..." : "💾 Salvar registros"}
          </Button>
        </CardContent>
      </Card>

      {/* Meals */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">🍽️ Refeições</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Select value={mealType} onValueChange={setMealType}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(mealLabels).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input placeholder="Descrição" value={mealDesc} onChange={(e) => setMealDesc(e.target.value)} className="flex-1" />
            <Input type="number" placeholder="kcal" value={mealCal} onChange={(e) => setMealCal(e.target.value)} className="w-20" />
            <Button size="icon" onClick={addMeal}><Plus className="h-4 w-4" /></Button>
          </div>
          {meals.map((m) => (
            <div key={m.id} className="flex items-center justify-between rounded-lg bg-secondary p-3">
              <div>
                <span className="text-xs font-medium text-primary">{mealLabels[m.meal_type] || m.meal_type}</span>
                <p className="text-sm">{m.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{m.calories} kcal</span>
                <Button size="icon" variant="ghost" onClick={() => deleteMeal(m.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Activities */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">🏃 Atividades Físicas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Select value={actType} onValueChange={setActType}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="walk">Caminhada</SelectItem>
                <SelectItem value="run">Corrida</SelectItem>
                <SelectItem value="gym">Musculação</SelectItem>
                <SelectItem value="swim">Natação</SelectItem>
                <SelectItem value="bike">Ciclismo</SelectItem>
                <SelectItem value="yoga">Yoga</SelectItem>
                <SelectItem value="other">Outro</SelectItem>
              </SelectContent>
            </Select>
            <Input type="number" placeholder="min" value={actMin} onChange={(e) => setActMin(e.target.value)} className="w-20" />
            <Input type="number" placeholder="kcal" value={actCal} onChange={(e) => setActCal(e.target.value)} className="w-20" />
            <Button size="icon" onClick={addActivity}><Plus className="h-4 w-4" /></Button>
          </div>
          {activities.map((a) => (
            <div key={a.id} className="flex items-center justify-between rounded-lg bg-secondary p-3">
              <div>
                <span className="text-sm font-medium">{a.activity_type}</span>
                <span className="ml-2 text-sm text-muted-foreground">{a.duration_minutes} min</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm">{a.calories_burned} kcal</span>
                <Button size="icon" variant="ghost" onClick={() => deleteActivity(a.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
