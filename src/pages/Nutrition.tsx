import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Apple, Beef, Wheat, Droplet, Leaf, Search, Camera, Image } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { foodDatabase, findFood, calculateNutrition, FoodItem } from "@/lib/foodDatabase";
import { MacroPieChart } from "@/components/charts/MacroPieChart";
import { MacroBarChart } from "@/components/charts/MacroBarChart";
import { CalorieGauge } from "@/components/charts/CalorieGauge";
import { ShareToFeedButton } from "@/components/ShareToFeedButton";
import { calculateBMR, calculateTDEE, calculateCalorieGoal } from "@/lib/calculations";

const mealTypeLabels: Record<string, string> = {
  breakfast: "☕ Café da manhã", lunch: "🍛 Almoço", dinner: "🍽️ Jantar", snack: "🍎 Lanche",
};
const mealTypeIcons: Record<string, string> = {
  breakfast: "☕", lunch: "🍛", dinner: "🍽️", snack: "🍎",
};

const processingLabels: Record<string, { label: string; color: string }> = {
  natural: { label: "In natura", color: "bg-primary/20 text-primary" },
  minimally_processed: { label: "Min. processado", color: "bg-primary/10 text-primary" },
  processed: { label: "Processado", color: "bg-accent/20 text-accent-foreground" },
  ultra_processed: { label: "Ultraprocessado", color: "bg-destructive/20 text-destructive" },
};

const glycemicLabels: Record<string, { label: string; color: string }> = {
  low: { label: "Baixo", color: "text-primary" },
  moderate: { label: "Moderado", color: "text-accent-foreground" },
  high: { label: "Alto", color: "text-destructive" },
};

const unitOptions = [
  { value: "g", label: "gramas (g)" }, { value: "unidade", label: "unidade" },
  { value: "porção", label: "porção" }, { value: "colher", label: "colher de sopa" },
  { value: "colher de chá", label: "colher de chá" }, { value: "xícara", label: "xícara" },
  { value: "fatia", label: "fatia" }, { value: "copo", label: "copo" }, { value: "ml", label: "ml" },
];

interface Meal {
  id: string; meal_type: string; description: string | null; quantity: string;
  meal_time: string; notes: string; calories: number; protein: number;
  carbs: number; fat: number; fiber: number; processing_level: string; glycemic_impact: string;
  photo_url: string | null;
}

export default function Nutrition() {
  const { user } = useAuth();
  const { toast } = useToast();
  const today = new Date().toISOString().split("T")[0];
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [meals, setMeals] = useState<Meal[]>([]);
  const [mealType, setMealType] = useState("lunch");
  const [desc, setDesc] = useState("");
  const [quantityValue, setQuantityValue] = useState("1");
  const [unit, setUnit] = useState("porção");
  const [mealTime, setMealTime] = useState("12:00");
  const [notes, setNotes] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [calorieGoal, setCalorieGoal] = useState(0);

  const [matchedFood, setMatchedFood] = useState<FoodItem | null>(null);
  const [suggestions, setSuggestions] = useState<FoodItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    const q = desc.toLowerCase().trim();
    if (q.length < 2) { setSuggestions([]); setMatchedFood(null); return; }
    const matches = foodDatabase.filter(f =>
      f.name.toLowerCase().includes(q) || f.aliases.some(a => a.includes(q) || q.includes(a))
    ).slice(0, 5);
    setSuggestions(matches);
    setMatchedFood(findFood(q));
  }, [desc]);

  const computedNutrition = useMemo(() => {
    if (!matchedFood) return null;
    return calculateNutrition(matchedFood, parseFloat(quantityValue) || 1, unit);
  }, [matchedFood, quantityValue, unit]);

  const loadMeals = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase.from("meals").select("*").eq("user_id", user.id).eq("meal_date", today).order("created_at");
    if (data) setMeals(data as Meal[]);
  }, [user, today]);

  useEffect(() => { loadMeals(); }, [loadMeals]);

  // Load calorie goal
  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("current_weight, height_cm, age, sex, activity_level, main_goal").eq("id", user.id).single()
      .then(({ data }) => {
        if (data?.current_weight && data?.height_cm && data?.age && data?.sex) {
          const tdee = calculateTDEE(calculateBMR(data.current_weight, data.height_cm, data.age, data.sex), data.activity_level || "moderate");
          setCalorieGoal(data.main_goal ? calculateCalorieGoal(tdee, data.main_goal) : tdee);
        }
      });
  }, [user]);

  const selectSuggestion = (food: FoodItem) => {
    setDesc(food.name); setMatchedFood(food); setShowSuggestions(false);
    setUnit("porção"); setQuantityValue("1");
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const uploadPhoto = async (): Promise<string | null> => {
    if (!photoFile || !user) return null;
    const ext = photoFile.name.split(".").pop();
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("meal-photos").upload(path, photoFile);
    if (error) return null;
    const { data } = supabase.storage.from("meal-photos").getPublicUrl(path);
    return data.publicUrl;
  };

  const addMeal = async () => {
    if (!user || !desc.trim()) return;
    const qty = parseFloat(quantityValue) || 1;
    let cal = 0, p = 0, c = 0, f = 0, fi = 0, proc = "natural", glyc = "low";
    let quantityStr = `${qty} ${unit}`;
    if (matchedFood && computedNutrition) {
      cal = computedNutrition.calories; p = computedNutrition.protein;
      c = computedNutrition.carbs; f = computedNutrition.fat; fi = computedNutrition.fiber;
      proc = computedNutrition.processing; glyc = computedNutrition.glycemic;
      quantityStr = `${qty} ${unit} (~${computedNutrition.grams}g)`;
    }

    const photoUrl = await uploadPhoto();

    const { error } = await supabase.from("meals").insert({
      user_id: user.id, meal_date: today, meal_type: mealType,
      description: desc.trim(), quantity: quantityStr, meal_time: mealTime,
      notes: notes.trim(), calories: cal, protein: p, carbs: c, fat: f,
      fiber: fi, processing_level: proc, glycemic_impact: glyc,
      photo_url: photoUrl,
    });

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      setDesc(""); setQuantityValue("1"); setNotes(""); setMatchedFood(null);
      setPhotoFile(null); setPhotoPreview(null);
      loadMeals();
    }
  };

  const deleteMeal = async (id: string) => {
    await supabase.from("meals").delete().eq("id", id);
    loadMeals();
  };

  const totals = meals.reduce(
    (acc, m) => ({
      cal: acc.cal + (m.calories || 0),
      protein: acc.protein + Number(m.protein || 0),
      carbs: acc.carbs + Number(m.carbs || 0),
      fat: acc.fat + Number(m.fat || 0),
      fiber: acc.fiber + Number(m.fiber || 0),
    }),
    { cal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
  );

  // Group meals by type
  const mealsByType = meals.reduce<Record<string, Meal[]>>((acc, m) => {
    if (!acc[m.meal_type]) acc[m.meal_type] = [];
    acc[m.meal_type].push(m);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">🍎 Alimentação</h1>

      {/* Visual calorie gauge + macro distribution */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-4 flex justify-center">
            <CalorieGauge consumed={totals.cal} goal={calorieGoal || 2000} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-muted-foreground mb-2">Distribuição de Macros</p>
            <MacroPieChart protein={totals.protein} carbs={totals.carbs} fat={totals.fat} />
          </CardContent>
        </Card>
      </div>

      {/* Macro bar chart */}
      <Card>
        <CardContent className="p-4">
          <p className="text-xs font-semibold text-muted-foreground mb-2">Macronutrientes (g)</p>
          <MacroBarChart protein={totals.protein} carbs={totals.carbs} fat={totals.fat} fiber={totals.fiber} calories={totals.cal} />
        </CardContent>
      </Card>

      {/* Daily totals cards */}
      <div className="grid grid-cols-5 gap-2">
        {[
          { icon: Apple, label: "Calorias", value: `${totals.cal}`, unit: "kcal", color: "text-wellness-pink" },
          { icon: Beef, label: "Proteína", value: `${totals.protein.toFixed(0)}`, unit: "g", color: "text-destructive" },
          { icon: Wheat, label: "Carbos", value: `${totals.carbs.toFixed(0)}`, unit: "g", color: "text-wellness-orange" },
          { icon: Droplet, label: "Gordura", value: `${totals.fat.toFixed(0)}`, unit: "g", color: "text-wellness-blue" },
          { icon: Leaf, label: "Fibras", value: `${totals.fiber.toFixed(0)}`, unit: "g", color: "text-primary" },
        ].map((t) => (
          <Card key={t.label}>
            <CardContent className="p-2.5 text-center">
              <t.icon className={`h-4 w-4 mx-auto ${t.color} mb-0.5`} />
              <p className="text-sm font-bold">{t.value}</p>
              <p className="text-[9px] text-muted-foreground">{t.unit}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Add meal form */}
      <Card>
        <CardHeader><CardTitle className="text-base">Registrar Refeição</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Select value={mealType} onValueChange={setMealType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(mealTypeLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input type="time" value={mealTime} onChange={(e) => setMealTime(e.target.value)} />
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Nome do alimento (ex: arroz, frango, banana)"
              value={desc} onChange={(e) => { setDesc(e.target.value); setShowSuggestions(true); }}
              onFocus={() => setShowSuggestions(true)} className="pl-10" />
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute z-10 top-full mt-1 w-full bg-card border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                {suggestions.map(s => (
                  <button key={s.name} onClick={() => selectSuggestion(s)}
                    className="w-full text-left px-4 py-2 hover:bg-secondary text-sm border-b last:border-0 transition-colors">
                    <span className="font-medium">{s.name}</span>
                    <span className="text-xs text-muted-foreground ml-2">{s.calories}kcal/100g</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Quantidade</label>
              <Input type="number" step="0.5" min="0.5" value={quantityValue} onChange={e => setQuantityValue(e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Unidade</label>
              <Select value={unit} onValueChange={setUnit}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {unitOptions.map(u => <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {matchedFood && computedNutrition && (
            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="p-3">
                <p className="text-xs font-medium text-primary mb-2">✅ Valores calculados</p>
                <MacroBarChart protein={computedNutrition.protein} carbs={computedNutrition.carbs} fat={computedNutrition.fat} fiber={computedNutrition.fiber} calories={computedNutrition.calories} />
                <div className="flex gap-2 mt-2 flex-wrap">
                  <Badge variant="secondary" className="text-[10px]">{computedNutrition.calories} kcal</Badge>
                  <Badge variant="secondary" className="text-[10px]">{processingLabels[computedNutrition.processing]?.label}</Badge>
                  <Badge variant="secondary" className="text-[10px]">~{computedNutrition.grams}g</Badge>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Photo upload */}
          <div>
            <input ref={fileInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhotoSelect} />
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="gap-1.5">
                <Camera className="h-3.5 w-3.5" /> Foto do prato
              </Button>
              {photoPreview && (
                <Button type="button" variant="ghost" size="sm" onClick={() => { setPhotoFile(null); setPhotoPreview(null); }}>
                  Remover foto
                </Button>
              )}
            </div>
            {photoPreview && (
              <img src={photoPreview} alt="Preview" className="mt-2 rounded-lg max-h-40 object-cover w-full" />
            )}
          </div>

          <Textarea placeholder="Observações (opcional)" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={500} />

          <Button onClick={addMeal} className="w-full" disabled={!desc.trim()}>
            <Plus className="h-4 w-4 mr-1" /> Adicionar Refeição
          </Button>
        </CardContent>
      </Card>

      {/* Meals grouped by type with charts */}
      {Object.entries(mealsByType).map(([type, typeMeals]) => {
        const typeTotal = typeMeals.reduce((acc, m) => ({
          cal: acc.cal + (m.calories || 0),
          protein: acc.protein + Number(m.protein || 0),
          carbs: acc.carbs + Number(m.carbs || 0),
          fat: acc.fat + Number(m.fat || 0),
          fiber: acc.fiber + Number(m.fiber || 0),
        }), { cal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });

        return (
          <Card key={type}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">{mealTypeLabels[type] || type}</CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">{typeTotal.cal} kcal</Badge>
                  <ShareToFeedButton
                    activityType="recipe_cooked"
                    defaultContent={`${mealTypeIcons[type] || "🍽️"} Meu ${(mealTypeLabels[type] || type).replace(/^[^\s]+\s/, "")}: ${typeMeals.map(m => m.description).join(", ")} — ${typeTotal.cal} kcal`}
                    metadata={{ calories: typeTotal.cal, protein: typeTotal.protein, carbs: typeTotal.carbs, fat: typeTotal.fat }}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Mini macro chart per meal type */}
              {typeTotal.cal > 0 && (
                <div className="bg-secondary/50 rounded-lg p-3">
                  <MacroPieChart protein={typeTotal.protein} carbs={typeTotal.carbs} fat={typeTotal.fat} size={80} />
                </div>
              )}

              {typeMeals.map(m => {
                const proc = processingLabels[m.processing_level] || processingLabels.natural;
                const glyc = glycemicLabels[m.glycemic_impact] || glycemicLabels.low;
                return (
                  <div key={m.id} className="space-y-2 border-b last:border-0 pb-3 last:pb-0">
                    {m.photo_url && (
                      <img src={m.photo_url} alt={m.description || ""} className="rounded-lg w-full max-h-48 object-cover" />
                    )}
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{m.description}</p>
                        <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                          <span className="text-[10px] text-muted-foreground">{m.meal_time?.slice(0, 5)}</span>
                          {m.quantity && <span className="text-[10px] text-muted-foreground">· {m.quantity}</span>}
                          <Badge variant="outline" className={`text-[9px] ${proc.color}`}>{proc.label}</Badge>
                          <Badge variant="outline" className={`text-[9px] ${glyc.color}`}>IG: {glyc.label}</Badge>
                        </div>
                      </div>
                      <Button size="icon" variant="ghost" onClick={() => deleteMeal(m.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-5 gap-1 text-center text-[10px] bg-muted/50 rounded-md p-1.5">
                      <div><span className="font-bold">{m.calories}</span> kcal</div>
                      <div><span className="font-bold">{Number(m.protein || 0).toFixed(0)}</span>g P</div>
                      <div><span className="font-bold">{Number(m.carbs || 0).toFixed(0)}</span>g C</div>
                      <div><span className="font-bold">{Number(m.fat || 0).toFixed(0)}</span>g G</div>
                      <div><span className="font-bold">{Number(m.fiber || 0).toFixed(0)}</span>g F</div>
                    </div>
                    {m.notes && <p className="text-xs text-muted-foreground italic">{m.notes}</p>}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        );
      })}

      {meals.length === 0 && (
        <p className="text-center text-sm text-muted-foreground">Nenhuma refeição registrada hoje.</p>
      )}
    </div>
  );
}
