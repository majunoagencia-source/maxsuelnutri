import { useEffect, useState, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Droplets, Moon, Timer, Scale, Plus, Trash2, Search, Camera, Loader2 } from "lucide-react";
import { DeleteConfirmDialog } from "@/components/DeleteConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { calculateActivityCalories, activityLabels, intensityLabels } from "@/lib/foodDatabase";
import { MacroPieChart } from "@/components/charts/MacroPieChart";
import { MacroBarChart } from "@/components/charts/MacroBarChart";
import { ShareToFeedButton } from "@/components/ShareToFeedButton";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { BarChart, Bar, XAxis, ResponsiveContainer, Cell, YAxis } from "recharts";

export default function Diary() {
  const { user } = useAuth();
  const { toast } = useToast();
  const today = new Date().toISOString().split("T")[0];
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [waterMl, setWaterMl] = useState(0);
  const [sleepHours, setSleepHours] = useState(0);
  const [fastingHours, setFastingHours] = useState(0);
  const [weight, setWeight] = useState("");
  const [notes, setNotes] = useState("");

  const [meals, setMeals] = useState<any[]>([]);
  const [mealType, setMealType] = useState("breakfast");
  const [mealDesc, setMealDesc] = useState("");
  const [mealQty, setMealQty] = useState("1");
  const [mealUnit, setMealUnit] = useState("porção");
  const [matchedFood, setMatchedFood] = useState<any | null>(null);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchingFood, setSearchingFood] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [activities, setActivities] = useState<any[]>([]);
  const [actType, setActType] = useState("walk");
  const [actMin, setActMin] = useState("");
  const [actIntensity, setActIntensity] = useState("moderate");
  const [userWeight, setUserWeight] = useState(70);

  const [saving, setSaving] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const searchFoods = useCallback(async (query: string) => {
    const q = query.trim();
    if (q.length < 2) { setSuggestions([]); setMatchedFood(null); setSearchingFood(false); return; }
    setSearchingFood(true);
    try {
      const { data } = await supabase
        .from("foods")
        .select("id, name, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fiber_per_100g, base_portion_g, processing_level, glycemic_impact")
        .ilike("name", `%${q}%`)
        .limit(10);
      if (data) {
        const lower = q.toLowerCase();
        const sorted = data.sort((a, b) => {
          const aName = a.name.toLowerCase();
          const bName = b.name.toLowerCase();
          if (aName === lower) return -1;
          if (bName === lower) return 1;
          if (aName.startsWith(lower) && !bName.startsWith(lower)) return -1;
          if (bName.startsWith(lower) && !aName.startsWith(lower)) return 1;
          return aName.localeCompare(bName);
        });
        setSuggestions(sorted);
      } else {
        setSuggestions([]);
      }
    } catch {
      setSuggestions([]);
    } finally {
      setSearchingFood(false);
    }
  }, []);

  const handleMealDescChange = (value: string) => {
    setMealDesc(value);
    setMatchedFood(null);
    setShowSuggestions(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => searchFoods(value), 300);
  };

  useEffect(() => {
    if (!user) return;
    loadData();
    supabase.from("profiles").select("current_weight").eq("id", user.id).single()
      .then(({ data }) => { if (data?.current_weight) setUserWeight(Number(data.current_weight)); });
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
    const { error } = await supabase.from("daily_logs").upsert({
      user_id: user.id, log_date: today, water_ml: waterMl,
      sleep_hours: sleepHours, fasting_hours: fastingHours,
      weight: weight ? parseFloat(weight) : null, notes,
    }, { onConflict: "user_id,log_date" });
    if (error) toast({ title: "Erro", description: error.message, variant: "destructive" });
    else toast({ title: "Diário salvo! ✅" });
    setSaving(false);
  };

  const selectSuggestion = (food: any) => {
    setMealDesc(food.name); setMatchedFood(food); setShowSuggestions(false);
    setMealUnit("porção"); setMealQty("1");
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const calcFoodNutrition = (food: any, qty: number, unit: string) => {
    const unitToGrams: Record<string, number> = {
      g: 1, kg: 1000, ml: 1, l: 1000,
      unidade: -1, "porção": -1, colher: 15, "xícara": 240, fatia: 30, copo: 250,
    };
    const conv = unitToGrams[unit.toLowerCase().trim()];
    let grams: number;
    if (conv === undefined) grams = qty;
    else if (conv === -1) grams = qty * (food.base_portion_g || 100);
    else grams = qty * conv;
    const factor = grams / 100;
    return {
      calories: Math.round((food.calories_per_100g || 0) * factor),
      protein: parseFloat(((food.protein_per_100g || 0) * factor).toFixed(1)),
      carbs: parseFloat(((food.carbs_per_100g || 0) * factor).toFixed(1)),
      fat: parseFloat(((food.fat_per_100g || 0) * factor).toFixed(1)),
      fiber: parseFloat(((food.fiber_per_100g || 0) * factor).toFixed(1)),
      processing: food.processing_level || "natural",
      glycemic: food.glycemic_impact || "low",
      grams: Math.round(grams),
    };
  };

  const addMeal = async () => {
    if (!user || !mealDesc.trim()) return;
    const qty = parseFloat(mealQty) || 1;
    let cal = 0, p = 0, c = 0, f = 0, fi = 0, proc = "natural", glyc = "low";
    let quantityStr = `${qty} ${mealUnit}`;
    if (matchedFood) {
      const n = calcFoodNutrition(matchedFood, qty, mealUnit);
      cal = n.calories; p = n.protein; c = n.carbs; f = n.fat; fi = n.fiber;
      proc = n.processing; glyc = n.glycemic;
      quantityStr = `${qty} ${mealUnit} (~${n.grams}g)`;
    }

    let photoUrl: string | null = null;
    if (photoFile) {
      const ext = photoFile.name.split(".").pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("meal-photos").upload(path, photoFile);
      if (!upErr) {
        const { data } = supabase.storage.from("meal-photos").getPublicUrl(path);
        photoUrl = data.publicUrl;
      }
    }

    const { error } = await supabase.from("meals").insert({
      user_id: user.id, meal_date: today, meal_type: mealType,
      description: mealDesc.trim(), quantity: quantityStr,
      calories: cal, protein: p, carbs: c, fat: f, fiber: fi,
      processing_level: proc, glycemic_impact: glyc, photo_url: photoUrl,
    });
    if (error) toast({ title: "Erro", description: error.message, variant: "destructive" });
    else { setMealDesc(""); setMealQty("1"); setMatchedFood(null); setPhotoFile(null); setPhotoPreview(null); loadData(); }
  };

  const deleteMeal = async (id: string) => { await supabase.from("meals").delete().eq("id", id); loadData(); };

  const addActivity = async () => {
    if (!user || !actMin) return;
    const duration = parseInt(actMin);
    const caloriesBurned = calculateActivityCalories(actType, duration, actIntensity, userWeight);
    const { error } = await supabase.from("activities").insert({
      user_id: user.id, activity_date: today, activity_type: actType,
      duration_minutes: duration, calories_burned: caloriesBurned,
    });
    if (error) toast({ title: "Erro", description: error.message, variant: "destructive" });
    else { setActMin(""); loadData(); }
  };

  const deleteActivity = async (id: string) => { await supabase.from("activities").delete().eq("id", id); loadData(); };

  const mealLabels: Record<string, string> = { breakfast: "Café da manhã", lunch: "Almoço", dinner: "Jantar", snack: "Lanche" };
  const mealPreview = matchedFood ? calcFoodNutrition(matchedFood, parseFloat(mealQty) || 1, mealUnit) : null;
  const actCalPreview = actMin ? calculateActivityCalories(actType, parseInt(actMin) || 0, actIntensity, userWeight) : 0;

  const mealTotals = meals.reduce((acc, m) => ({
    cal: acc.cal + (m.calories || 0), protein: acc.protein + Number(m.protein || 0),
    carbs: acc.carbs + Number(m.carbs || 0), fat: acc.fat + Number(m.fat || 0), fiber: acc.fiber + Number(m.fiber || 0),
  }), { cal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });

  const actTotals = activities.reduce((acc, a) => ({ min: acc.min + (a.duration_minutes || 0), cal: acc.cal + (a.calories_burned || 0) }), { min: 0, cal: 0 });

  // Activity chart data
  const actChartData = activities.map(a => ({
    name: activityLabels[a.activity_type] || a.activity_type,
    min: a.duration_minutes || 0,
    cal: a.calories_burned || 0,
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">📝 Diário de Hoje</h1>

      {/* Visual progress rings */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-4 gap-2">
            <ProgressRing value={waterMl} max={2500} label="Água" unit="ml" color="hsl(var(--wellness-blue))" icon="💧" />
            <ProgressRing value={sleepHours} max={8} label="Sono" unit="h" color="hsl(var(--wellness-purple))" icon="🌙" />
            <ProgressRing value={fastingHours} max={16} label="Jejum" unit="h" color="hsl(var(--wellness-orange))" icon="⏱️" />
            <ProgressRing value={actTotals.min} max={30} label="Atividade" unit="min" color="hsl(var(--wellness-green))" icon="🏃" />
          </div>
        </CardContent>
      </Card>

      {/* Quick metrics */}
      <Card>
        <CardHeader><CardTitle className="text-base">Registros Rápidos</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1 text-sm font-medium mb-1">
                <Droplets className="h-4 w-4 text-wellness-blue" /> Água (ml)
              </label>
              <div className="flex gap-2">
                <Input type="number" value={waterMl} onChange={e => setWaterMl(Number(e.target.value))} />
                <Button size="sm" variant="outline" onClick={() => setWaterMl(w => w + 250)}>+250</Button>
              </div>
            </div>
            <div>
              <label className="flex items-center gap-1 text-sm font-medium mb-1">
                <Moon className="h-4 w-4 text-wellness-purple" /> Sono (h)
              </label>
              <Input type="number" step="0.5" value={sleepHours} onChange={e => setSleepHours(Number(e.target.value))} />
            </div>
            <div>
              <label className="flex items-center gap-1 text-sm font-medium mb-1">
                <Timer className="h-4 w-4 text-wellness-orange" /> Jejum (h)
              </label>
              <Input type="number" step="0.5" value={fastingHours} onChange={e => setFastingHours(Number(e.target.value))} />
            </div>
            <div>
              <label className="flex items-center gap-1 text-sm font-medium mb-1">
                <Scale className="h-4 w-4 text-primary" /> Peso (kg)
              </label>
              <Input type="number" step="0.1" value={weight} onChange={e => setWeight(e.target.value)} placeholder="0.0" />
            </div>
          </div>
          <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Como foi seu dia?" rows={2} />
          <Button onClick={saveDailyLog} disabled={saving} className="w-full">
            {saving ? "Salvando..." : "💾 Salvar registros"}
          </Button>
        </CardContent>
      </Card>

      {/* Meals with charts */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">🍽️ Refeições</CardTitle>
            {mealTotals.cal > 0 && <Badge variant="secondary">{mealTotals.cal} kcal</Badge>}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Meal macro summary */}
          {mealTotals.cal > 0 && (
            <div className="bg-secondary/50 rounded-lg p-3">
              <MacroPieChart protein={mealTotals.protein} carbs={mealTotals.carbs} fat={mealTotals.fat} size={80} />
            </div>
          )}

          <Select value={mealType} onValueChange={setMealType}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.entries(mealLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
            </SelectContent>
          </Select>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar alimento..." value={mealDesc}
              onChange={e => handleMealDescChange(e.target.value)}
              onFocus={() => { setShowSuggestions(true); if (mealDesc.trim().length >= 2) searchFoods(mealDesc); }}
              className="pl-10" />
            {showSuggestions && (suggestions.length > 0 || searchingFood || (mealDesc.trim().length >= 2 && !searchingFood)) && (
              <div className="absolute z-10 top-full mt-1 w-full bg-card border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                {searchingFood && (
                  <div className="flex items-center justify-center gap-2 py-3 text-xs text-muted-foreground">
                    <Loader2 className="h-3 w-3 animate-spin" /> Buscando...
                  </div>
                )}
                {!searchingFood && suggestions.length === 0 && mealDesc.trim().length >= 2 && (
                  <div className="py-3 text-center text-xs text-muted-foreground">
                    Nenhum alimento encontrado
                  </div>
                )}
                {!searchingFood && suggestions.map(s => (
                  <button key={s.id} onClick={() => selectSuggestion(s)}
                    className="w-full text-left px-3 py-2 hover:bg-secondary text-sm border-b last:border-0">
                    <div className="font-medium">{s.name}</div>
                    <div className="text-xs text-muted-foreground">{s.calories_per_100g} kcal/100g • P: {s.protein_per_100g}g</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Input type="number" step="0.5" min="0.5" placeholder="Qtd" value={mealQty}
              onChange={e => setMealQty(e.target.value)} className="w-20" />
            <Select value={mealUnit} onValueChange={setMealUnit}>
              <SelectTrigger className="flex-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="g">gramas</SelectItem><SelectItem value="unidade">unidade</SelectItem>
                <SelectItem value="porção">porção</SelectItem><SelectItem value="colher">colher</SelectItem>
                <SelectItem value="xícara">xícara</SelectItem><SelectItem value="fatia">fatia</SelectItem>
                <SelectItem value="copo">copo</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={addMeal} disabled={!mealDesc.trim()}><Plus className="h-4 w-4" /></Button>
          </div>

          {mealPreview && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
              <MacroBarChart protein={mealPreview.protein} carbs={mealPreview.carbs} fat={mealPreview.fat} fiber={mealPreview.fiber} calories={mealPreview.calories} />
            </div>
          )}

          {/* Photo upload */}
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoSelect} />
          <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="gap-1.5">
            <Camera className="h-3.5 w-3.5" /> Foto do prato
          </Button>
          {photoPreview && <img src={photoPreview} alt="Preview" className="rounded-lg max-h-32 object-cover w-full" />}
        </CardContent>
      </Card>

      {/* Meals grouped by type with individual graphs */}
      {Object.entries(
        meals.reduce<Record<string, any[]>>((acc, m) => {
          if (!acc[m.meal_type]) acc[m.meal_type] = [];
          acc[m.meal_type].push(m);
          return acc;
        }, {})
      ).map(([type, typeMeals]) => {
        const typeTotal = typeMeals.reduce((acc: any, m: any) => ({
          cal: acc.cal + (m.calories || 0), protein: acc.protein + Number(m.protein || 0),
          carbs: acc.carbs + Number(m.carbs || 0), fat: acc.fat + Number(m.fat || 0), fiber: acc.fiber + Number(m.fiber || 0),
        }), { cal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });

        return (
          <Card key={type}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">{mealLabels[type] || type}</CardTitle>
                <Badge variant="secondary" className="text-xs">{typeTotal.cal} kcal</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {typeTotal.cal > 0 && (
                <div className="bg-secondary/50 rounded-lg p-3 space-y-2">
                  <MacroPieChart protein={typeTotal.protein} carbs={typeTotal.carbs} fat={typeTotal.fat} size={80} />
                  <MacroBarChart protein={typeTotal.protein} carbs={typeTotal.carbs} fat={typeTotal.fat} fiber={typeTotal.fiber} calories={typeTotal.cal} />
                </div>
              )}
              {typeMeals.map((m: any) => (
                <div key={m.id} className="space-y-2 rounded-lg bg-secondary p-3">
                  {m.photo_url && <img src={m.photo_url} alt="" className="rounded-md max-h-32 object-cover w-full" />}
                  <div className="flex items-center justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm truncate">{m.description}</p>
                      <p className="text-[10px] text-muted-foreground">{m.quantity} · {m.calories}kcal</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <ShareToFeedButton activityType="meal"
                        defaultContent={`${mealLabels[m.meal_type]}: ${m.description} — ${m.calories} kcal`}
                        photoUrl={m.photo_url}
                        metadata={{ calories: m.calories, protein: m.protein, carbs: m.carbs, fat: m.fat }} size="icon" variant="ghost" />
                      <DeleteConfirmDialog onConfirm={() => deleteMeal(m.id)} title="Excluir refeição?" description={`Deseja excluir "${m.description}"?`} />
                    </div>
                  </div>
                  <div className="grid grid-cols-5 gap-1 text-center text-[10px] bg-muted/50 rounded-md p-1.5">
                    <div><span className="font-bold">{m.calories}</span> kcal</div>
                    <div><span className="font-bold">{Number(m.protein || 0).toFixed(0)}</span>g P</div>
                    <div><span className="font-bold">{Number(m.carbs || 0).toFixed(0)}</span>g C</div>
                    <div><span className="font-bold">{Number(m.fat || 0).toFixed(0)}</span>g G</div>
                    <div><span className="font-bold">{Number(m.fiber || 0).toFixed(0)}</span>g F</div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        );
      })}

      {meals.length === 0 && (
        <p className="text-center text-sm text-muted-foreground">Nenhuma refeição registrada hoje.</p>
      )}

      {/* Activities with chart */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">🏃 Atividades Físicas</CardTitle>
            {actTotals.min > 0 && <Badge variant="secondary">{actTotals.cal} kcal</Badge>}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Activity chart */}
          {actChartData.length > 0 && (
            <div className="bg-secondary/50 rounded-lg p-3">
              <div className="h-[80px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={actChartData} barSize={24}>
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis hide />
                    <Bar dataKey="cal" fill="hsl(var(--wellness-green))" radius={[6, 6, 0, 0]} label={{ position: "top", fontSize: 9, fontWeight: 600 }} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[10px] text-center text-muted-foreground mt-1">Calorias por atividade</p>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <Select value={actType} onValueChange={setActType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(activityLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input type="number" placeholder="min" value={actMin} onChange={e => setActMin(e.target.value)} />
            <Select value={actIntensity} onValueChange={setActIntensity}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(intensityLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {actCalPreview > 0 && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-2 text-center">
              <span className="text-xs text-muted-foreground">Estimativa: </span>
              <span className="font-bold text-sm text-primary">{actCalPreview} kcal</span>
            </div>
          )}

          <Button onClick={addActivity} className="w-full" disabled={!actMin}>
            <Plus className="h-4 w-4 mr-1" /> Registrar Atividade
          </Button>

          {activities.map(a => (
            <div key={a.id} className="flex items-center justify-between rounded-lg bg-secondary p-3">
              <div>
                <span className="text-sm font-medium">{activityLabels[a.activity_type] || a.activity_type}</span>
                <span className="ml-2 text-sm text-muted-foreground">{a.duration_minutes} min</span>
              </div>
              <div className="flex items-center gap-1">
                <Badge variant="secondary" className="text-xs">{a.calories_burned} kcal</Badge>
                <ShareToFeedButton
                  activityType={a.activity_type === "walk" ? "walk_end" : "workout_end"}
                  defaultContent={`${activityLabels[a.activity_type] || a.activity_type} — ${a.duration_minutes} min, ${a.calories_burned} kcal queimadas 💪`}
                  size="icon" variant="ghost"
                />
                <DeleteConfirmDialog onConfirm={() => deleteActivity(a.id)} title="Excluir atividade?" description={`Deseja excluir "${activityLabels[a.activity_type] || a.activity_type}"?`} />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
