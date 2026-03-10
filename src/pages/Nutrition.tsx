import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Apple, Beef, Wheat, Droplet, Leaf, Search, Camera, X } from "lucide-react";
import { DeleteConfirmDialog } from "@/components/DeleteConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { foodDatabase, findFood, calculateNutrition, FoodItem } from "@/lib/foodDatabase";
import { MacroPieChart } from "@/components/charts/MacroPieChart";
import { MacroBarChart } from "@/components/charts/MacroBarChart";
import { CalorieGauge } from "@/components/charts/CalorieGauge";
import { ShareToFeedButton } from "@/components/ShareToFeedButton";
import { calculateBMR, calculateTDEE, calculateCalorieGoal } from "@/lib/calculations";
import { FoodRequestForm } from "@/components/FoodRequestForm";
import { MyFoodRequests } from "@/components/MyFoodRequests";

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

interface IngredientEntry {
  id: string;
  name: string;
  matchedFood: FoodItem | null;
  quantity: string;
  unit: string;
}

interface MealSummary {
  calories: number; protein: number; carbs: number; fat: number; fiber: number;
  items: string[];
}

let ingredientIdCounter = 0;
const newIngredient = (): IngredientEntry => ({
  id: String(++ingredientIdCounter),
  name: "",
  matchedFood: null,
  quantity: "1",
  unit: "porção",
});

export default function Nutrition() {
  const [foodRequestKey, setFoodRequestKey] = useState(0);
  const { user } = useAuth();
  const { toast } = useToast();
  const today = new Date().toISOString().split("T")[0];
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [meals, setMeals] = useState<Meal[]>([]);
  const [mealType, setMealType] = useState("lunch");
  const [mealTime, setMealTime] = useState("12:00");
  const [notes, setNotes] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [calorieGoal, setCalorieGoal] = useState(0);

  // Multi-ingredient state
  const [ingredients, setIngredients] = useState<IngredientEntry[]>([newIngredient()]);
  const [activeIngredientId, setActiveIngredientId] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<FoodItem[]>([]);

  // Summary dialog
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [lastSummary, setLastSummary] = useState<MealSummary | null>(null);

  // Search suggestions for active ingredient
  useEffect(() => {
    const active = ingredients.find(i => i.id === activeIngredientId);
    if (!active) { setSuggestions([]); return; }
    const q = active.name.toLowerCase().trim();
    if (q.length < 2) { setSuggestions([]); return; }
    const matches = foodDatabase.filter(f =>
      f.name.toLowerCase().includes(q) || f.aliases.some(a => a.includes(q) || q.includes(a))
    ).slice(0, 5);
    setSuggestions(matches);
  }, [ingredients, activeIngredientId]);

  const updateIngredient = (id: string, updates: Partial<IngredientEntry>) => {
    setIngredients(prev => prev.map(i => i.id === id ? { ...i, ...updates } : i));
  };

  const removeIngredient = (id: string) => {
    setIngredients(prev => prev.length <= 1 ? prev : prev.filter(i => i.id !== id));
  };

  const selectSuggestion = (ingredientId: string, food: FoodItem) => {
    updateIngredient(ingredientId, { name: food.name, matchedFood: food, quantity: "1", unit: "porção" });
    setActiveIngredientId(null);
    setSuggestions([]);
  };

  // Compute totals for all ingredients
  const ingredientsTotals = useMemo(() => {
    let cal = 0, p = 0, c = 0, f = 0, fi = 0;
    for (const ing of ingredients) {
      if (!ing.matchedFood) continue;
      const n = calculateNutrition(ing.matchedFood, parseFloat(ing.quantity) || 1, ing.unit);
      cal += n.calories; p += n.protein; c += n.carbs; f += n.fat; fi += n.fiber;
    }
    return { calories: cal, protein: p, carbs: c, fat: f, fiber: fi };
  }, [ingredients]);

  const hasValidIngredients = ingredients.some(i => i.name.trim().length > 0);

  const loadMeals = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase.from("meals").select("*").eq("user_id", user.id).eq("meal_date", today).order("created_at");
    if (data) setMeals(data as Meal[]);
  }, [user, today]);

  useEffect(() => { loadMeals(); }, [loadMeals]);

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
    if (!user || !hasValidIngredients) return;

    const photoUrl = await uploadPhoto();
    const allDescriptions: string[] = [];
    let totalCal = 0, totalP = 0, totalC = 0, totalF = 0, totalFi = 0;
    const quantityParts: string[] = [];

    for (const ing of ingredients) {
      if (!ing.name.trim()) continue;
      allDescriptions.push(ing.name.trim());
      const qty = parseFloat(ing.quantity) || 1;
      if (ing.matchedFood) {
        const n = calculateNutrition(ing.matchedFood, qty, ing.unit);
        totalCal += n.calories; totalP += n.protein; totalC += n.carbs;
        totalF += n.fat; totalFi += n.fiber;
        quantityParts.push(`${ing.name}: ${qty} ${ing.unit} (~${n.grams}g)`);
      } else {
        quantityParts.push(`${ing.name}: ${qty} ${ing.unit}`);
      }
    }

    const description = allDescriptions.join(", ");
    const quantity = quantityParts.join(" | ");

    const { error } = await supabase.from("meals").insert({
      user_id: user.id, meal_date: today, meal_type: mealType,
      description, quantity, meal_time: mealTime,
      notes: notes.trim(), calories: totalCal, protein: totalP,
      carbs: totalC, fat: totalF, fiber: totalFi,
      processing_level: "natural", glycemic_impact: "low",
      photo_url: photoUrl,
    });

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      setLastSummary({
        calories: totalCal, protein: totalP, carbs: totalC,
        fat: totalF, fiber: totalFi, items: allDescriptions,
      });
      setSummaryOpen(true);
      setIngredients([newIngredient()]);
      setNotes(""); setPhotoFile(null); setPhotoPreview(null);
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
          { icon: Apple, label: "Calorias", value: `${totals.cal}`, unit: "kcal", color: "text-destructive" },
          { icon: Beef, label: "Proteína", value: `${totals.protein.toFixed(0)}`, unit: "g", color: "text-destructive" },
          { icon: Wheat, label: "Carbos", value: `${totals.carbs.toFixed(0)}`, unit: "g", color: "text-accent-foreground" },
          { icon: Droplet, label: "Gordura", value: `${totals.fat.toFixed(0)}`, unit: "g", color: "text-primary" },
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

      {/* Add meal form — multi-ingredient */}
      <Card>
        <CardHeader><CardTitle className="text-base">Registrar Refeição</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Select value={mealType} onValueChange={setMealType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(mealTypeLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input type="time" value={mealTime} onChange={(e) => setMealTime(e.target.value)} />
          </div>

          {/* Ingredients list */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground">Ingredientes da refeição</p>
            {ingredients.map((ing, idx) => (
              <div key={ing.id} className="rounded-lg border bg-muted/30 p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-muted-foreground w-5 shrink-0">{idx + 1}.</span>
                  <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      placeholder="Nome do alimento (ex: arroz, frango)"
                      value={ing.name}
                      onChange={e => {
                        updateIngredient(ing.id, { name: e.target.value, matchedFood: findFood(e.target.value) });
                        setActiveIngredientId(ing.id);
                      }}
                      onFocus={() => setActiveIngredientId(ing.id)}
                      className="pl-8 h-9 text-sm"
                    />
                    {activeIngredientId === ing.id && suggestions.length > 0 && (
                      <div className="absolute z-20 top-full mt-1 w-full bg-card border rounded-lg shadow-lg max-h-40 overflow-y-auto">
                        {suggestions.map(s => (
                          <button key={s.name} onClick={() => selectSuggestion(ing.id, s)}
                            className="w-full text-left px-3 py-2 hover:bg-secondary text-sm border-b last:border-0 transition-colors">
                            <span className="font-medium">{s.name}</span>
                            <span className="text-xs text-muted-foreground ml-2">{s.calories}kcal/100g</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {ingredients.length > 1 && (
                    <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0" onClick={() => removeIngredient(ing.id)}>
                      <X className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input type="number" step="0.5" min="0.5" placeholder="Qtd"
                    value={ing.quantity} onChange={e => updateIngredient(ing.id, { quantity: e.target.value })}
                    className="h-8 text-sm" />
                  <Select value={ing.unit} onValueChange={v => updateIngredient(ing.id, { unit: v })}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {unitOptions.map(u => <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {ing.matchedFood && (
                  <div className="flex gap-1.5 flex-wrap">
                    <Badge variant="secondary" className="text-[10px]">
                      {calculateNutrition(ing.matchedFood, parseFloat(ing.quantity) || 1, ing.unit).calories} kcal
                    </Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      P: {calculateNutrition(ing.matchedFood, parseFloat(ing.quantity) || 1, ing.unit).protein.toFixed(0)}g
                    </Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      C: {calculateNutrition(ing.matchedFood, parseFloat(ing.quantity) || 1, ing.unit).carbs.toFixed(0)}g
                    </Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      G: {calculateNutrition(ing.matchedFood, parseFloat(ing.quantity) || 1, ing.unit).fat.toFixed(0)}g
                    </Badge>
                  </div>
                )}
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setIngredients(prev => [...prev, newIngredient()])} className="w-full gap-1.5">
              <Plus className="h-3.5 w-3.5" /> Adicionar ingrediente
            </Button>
          </div>

          {/* Live totals preview */}
          {ingredientsTotals.calories > 0 && (
            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="p-3 space-y-2">
                <p className="text-xs font-medium text-primary">📊 Prévia da refeição</p>
                <MacroBarChart protein={ingredientsTotals.protein} carbs={ingredientsTotals.carbs} fat={ingredientsTotals.fat} fiber={ingredientsTotals.fiber} calories={ingredientsTotals.calories} />
                <div className="flex gap-2 flex-wrap">
                  <Badge variant="secondary" className="text-[10px]">{ingredientsTotals.calories} kcal</Badge>
                  <Badge variant="secondary" className="text-[10px]">P: {ingredientsTotals.protein.toFixed(0)}g</Badge>
                  <Badge variant="secondary" className="text-[10px]">C: {ingredientsTotals.carbs.toFixed(0)}g</Badge>
                  <Badge variant="secondary" className="text-[10px]">G: {ingredientsTotals.fat.toFixed(0)}g</Badge>
                  <Badge variant="secondary" className="text-[10px]">F: {ingredientsTotals.fiber.toFixed(0)}g</Badge>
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

          <Button onClick={addMeal} className="w-full" disabled={!hasValidIngredients}>
            <Plus className="h-4 w-4 mr-1" /> Registrar Refeição
          </Button>
        </CardContent>
      </Card>

      {/* Summary popup dialog */}
      <Dialog open={summaryOpen} onOpenChange={setSummaryOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">✅ Refeição Registrada!</DialogTitle>
          </DialogHeader>
          {lastSummary && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {mealTypeLabels[mealType] || "Refeição"}: <span className="font-medium text-foreground">{lastSummary.items.join(", ")}</span>
              </p>

              <div className="grid grid-cols-5 gap-1.5 text-center">
                {[
                  { label: "Calorias", value: lastSummary.calories, unit: "kcal", color: "text-destructive" },
                  { label: "Proteína", value: `${lastSummary.protein.toFixed(0)}`, unit: "g", color: "text-destructive" },
                  { label: "Carbos", value: `${lastSummary.carbs.toFixed(0)}`, unit: "g", color: "text-accent-foreground" },
                  { label: "Gordura", value: `${lastSummary.fat.toFixed(0)}`, unit: "g", color: "text-primary" },
                  { label: "Fibras", value: `${lastSummary.fiber.toFixed(0)}`, unit: "g", color: "text-primary" },
                ].map(t => (
                  <div key={t.label} className="bg-muted/50 rounded-md p-2">
                    <p className={`text-sm font-bold ${t.color}`}>{t.value}</p>
                    <p className="text-[9px] text-muted-foreground">{t.unit}</p>
                  </div>
                ))}
              </div>

              <MacroPieChart protein={lastSummary.protein} carbs={lastSummary.carbs} fat={lastSummary.fat} size={120} />

              <MacroBarChart protein={lastSummary.protein} carbs={lastSummary.carbs} fat={lastSummary.fat} fiber={lastSummary.fiber} calories={lastSummary.calories} />

              {calorieGoal > 0 && (
                <div className="text-center">
                  <CalorieGauge consumed={totals.cal} goal={calorieGoal} />
                  <p className="text-[10px] text-muted-foreground mt-1">Progresso diário após esta refeição</p>
                </div>
              )}

              <Button variant="outline" className="w-full" onClick={() => setSummaryOpen(false)}>
                Fechar
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Meals grouped by type */}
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
                    activityType="meal"
                    defaultContent={`${mealTypeIcons[type] || "🍽️"} Meu ${(mealTypeLabels[type] || type).replace(/^[^\s]+\s/, "")}: ${typeMeals.map(m => m.description).join(", ")} — ${typeTotal.cal} kcal`}
                    metadata={{ calories: typeTotal.cal, protein: typeTotal.protein, carbs: typeTotal.carbs, fat: typeTotal.fat }}
                    photoUrl={typeMeals.find(m => m.photo_url)?.photo_url}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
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
                          <Badge variant="outline" className={`text-[9px] ${proc.color}`}>{proc.label}</Badge>
                          <Badge variant="outline" className={`text-[9px] ${glyc.color}`}>IG: {glyc.label}</Badge>
                        </div>
                      </div>
                      <DeleteConfirmDialog
                        onConfirm={() => deleteMeal(m.id)}
                        title="Excluir refeição?"
                        description={`Deseja excluir "${m.description}"? Essa ação não pode ser desfeita.`}
                      />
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

      {/* Food request with AI */}
      <FoodRequestForm onRequestSent={() => setFoodRequestKey(k => k + 1)} />
      <MyFoodRequests refreshKey={foodRequestKey} />
    </div>
  );
}
