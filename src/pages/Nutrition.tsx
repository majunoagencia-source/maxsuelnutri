import { useEffect, useState, useCallback, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Apple, Beef, Wheat, Droplet, Leaf, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { foodDatabase, findFood, calculateNutrition, FoodItem } from "@/lib/foodDatabase";

const mealTypeLabels: Record<string, string> = {
  breakfast: "Café da manhã",
  lunch: "Almoço",
  dinner: "Jantar",
  snack: "Lanche",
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
  { value: "g", label: "gramas (g)" },
  { value: "unidade", label: "unidade" },
  { value: "porção", label: "porção" },
  { value: "colher", label: "colher de sopa" },
  { value: "colher de chá", label: "colher de chá" },
  { value: "xícara", label: "xícara" },
  { value: "fatia", label: "fatia" },
  { value: "copo", label: "copo" },
  { value: "ml", label: "ml" },
];

interface Meal {
  id: string; meal_type: string; description: string | null; quantity: string;
  meal_time: string; notes: string; calories: number; protein: number;
  carbs: number; fat: number; fiber: number; processing_level: string; glycemic_impact: string;
}

export default function Nutrition() {
  const { user } = useAuth();
  const { toast } = useToast();
  const today = new Date().toISOString().split("T")[0];

  const [meals, setMeals] = useState<Meal[]>([]);
  const [mealType, setMealType] = useState("lunch");
  const [desc, setDesc] = useState("");
  const [quantityValue, setQuantityValue] = useState("1");
  const [unit, setUnit] = useState("porção");
  const [mealTime, setMealTime] = useState("12:00");
  const [notes, setNotes] = useState("");

  // Auto-detected food
  const [matchedFood, setMatchedFood] = useState<FoodItem | null>(null);
  const [suggestions, setSuggestions] = useState<FoodItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Search food on desc change
  useEffect(() => {
    const q = desc.toLowerCase().trim();
    if (q.length < 2) { setSuggestions([]); setMatchedFood(null); return; }
    const matches = foodDatabase.filter(f =>
      f.name.toLowerCase().includes(q) || f.aliases.some(a => a.includes(q) || q.includes(a))
    ).slice(0, 5);
    setSuggestions(matches);
    const exact = findFood(q);
    setMatchedFood(exact);
  }, [desc]);

  // Computed nutrition
  const computedNutrition = useMemo(() => {
    if (!matchedFood) return null;
    const qty = parseFloat(quantityValue) || 1;
    return calculateNutrition(matchedFood, qty, unit);
  }, [matchedFood, quantityValue, unit]);

  const loadMeals = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("meals").select("*").eq("user_id", user.id).eq("meal_date", today).order("created_at");
    if (data) setMeals(data as Meal[]);
  }, [user, today]);

  useEffect(() => { loadMeals(); }, [loadMeals]);

  const selectSuggestion = (food: FoodItem) => {
    setDesc(food.name);
    setMatchedFood(food);
    setShowSuggestions(false);
    // Auto-set unit to portion
    setUnit("porção");
    setQuantityValue("1");
  };

  const addMeal = async () => {
    if (!user || !desc.trim()) return;

    const qty = parseFloat(quantityValue) || 1;
    let cal = 0, p = 0, c = 0, f = 0, fi = 0, proc = "natural", glyc = "low";
    let quantityStr = `${qty} ${unit}`;

    if (matchedFood && computedNutrition) {
      cal = computedNutrition.calories;
      p = computedNutrition.protein;
      c = computedNutrition.carbs;
      f = computedNutrition.fat;
      fi = computedNutrition.fiber;
      proc = computedNutrition.processing;
      glyc = computedNutrition.glycemic;
      quantityStr = `${qty} ${unit} (~${computedNutrition.grams}g)`;
    }

    const { error } = await supabase.from("meals").insert({
      user_id: user.id, meal_date: today, meal_type: mealType,
      description: desc.trim(), quantity: quantityStr, meal_time: mealTime,
      notes: notes.trim(), calories: cal, protein: p, carbs: c, fat: f,
      fiber: fi, processing_level: proc, glycemic_impact: glyc,
    });

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      setDesc(""); setQuantityValue("1"); setNotes(""); setMatchedFood(null);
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

  const estimateSatiety = (m: Meal) => {
    const pr = Number(m.protein || 0);
    const fi = Number(m.fiber || 0);
    if (pr >= 20 && fi >= 5) return "Alta";
    if (pr >= 10 || fi >= 3) return "Média";
    return "Baixa";
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">🍎 Alimentação</h1>

      {/* Daily totals */}
      <div className="grid grid-cols-5 gap-2">
        {[
          { icon: Apple, label: "Calorias", value: `${totals.cal}`, unit: "kcal", color: "text-wellness-pink" },
          { icon: Beef, label: "Proteína", value: `${totals.protein.toFixed(0)}`, unit: "g", color: "text-destructive" },
          { icon: Wheat, label: "Carbos", value: `${totals.carbs.toFixed(0)}`, unit: "g", color: "text-wellness-orange" },
          { icon: Droplet, label: "Gordura", value: `${totals.fat.toFixed(0)}`, unit: "g", color: "text-accent-foreground" },
          { icon: Leaf, label: "Fibras", value: `${totals.fiber.toFixed(0)}`, unit: "g", color: "text-primary" },
        ].map((t) => (
          <Card key={t.label}>
            <CardContent className="p-3 text-center">
              <t.icon className={`h-5 w-5 mx-auto ${t.color} mb-1`} />
              <p className="text-lg font-bold">{t.value}</p>
              <p className="text-[10px] text-muted-foreground">{t.unit}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Add meal form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Registrar Refeição</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Select value={mealType} onValueChange={setMealType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(mealTypeLabels).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input type="time" value={mealTime} onChange={(e) => setMealTime(e.target.value)} />
          </div>

          {/* Food search with autocomplete */}
          <div className="relative">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Nome do alimento (ex: arroz, frango, banana)"
                value={desc} onChange={(e) => { setDesc(e.target.value); setShowSuggestions(true); }}
                onFocus={() => setShowSuggestions(true)} className="pl-10" />
            </div>
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute z-10 top-full mt-1 w-full bg-card border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                {suggestions.map(s => (
                  <button key={s.name} onClick={() => selectSuggestion(s)}
                    className="w-full text-left px-4 py-2 hover:bg-secondary text-sm border-b last:border-0 transition-colors">
                    <span className="font-medium">{s.name}</span>
                    <span className="text-xs text-muted-foreground ml-2">{s.calories}kcal/100g · {s.portionLabel}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quantity + Unit */}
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
                  {unitOptions.map(u => (
                    <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Auto-calculated preview */}
          {matchedFood && computedNutrition && (
            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="p-3">
                <p className="text-xs font-medium text-primary mb-2">✅ Valores calculados automaticamente</p>
                <div className="grid grid-cols-5 gap-2 text-center text-[10px]">
                  <div><span className="font-bold text-sm">{computedNutrition.calories}</span><br />kcal</div>
                  <div><span className="font-bold text-sm">{computedNutrition.protein}</span><br />prot (g)</div>
                  <div><span className="font-bold text-sm">{computedNutrition.carbs}</span><br />carb (g)</div>
                  <div><span className="font-bold text-sm">{computedNutrition.fat}</span><br />gord (g)</div>
                  <div><span className="font-bold text-sm">{computedNutrition.fiber}</span><br />fib (g)</div>
                </div>
                <div className="flex gap-2 mt-2 flex-wrap">
                  <Badge variant="secondary" className="text-[10px]">{processingLabels[computedNutrition.processing]?.label}</Badge>
                  <Badge variant="secondary" className="text-[10px]">IG: {glycemicLabels[computedNutrition.glycemic]?.label}</Badge>
                  <Badge variant="secondary" className="text-[10px]">~{computedNutrition.grams}g</Badge>
                </div>
              </CardContent>
            </Card>
          )}

          {!matchedFood && desc.length >= 2 && (
            <p className="text-xs text-muted-foreground">⚠️ Alimento não encontrado na base. Os valores serão estimados como 0. Use a página de Alimentação detalhada para cadastrar manualmente.</p>
          )}

          <Textarea placeholder="Observações (opcional)" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={500} />

          <Button onClick={addMeal} className="w-full" disabled={!desc.trim()}>
            <Plus className="h-4 w-4 mr-1" /> Adicionar Refeição
          </Button>
        </CardContent>
      </Card>

      {/* Meals list */}
      {meals.map((m) => {
        const satiety = estimateSatiety(m);
        const proc = processingLabels[m.processing_level] || processingLabels.natural;
        const glyc = glycemicLabels[m.glycemic_impact] || glycemicLabels.low;

        return (
          <Card key={m.id}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-primary">{mealTypeLabels[m.meal_type] || m.meal_type}</span>
                    <span className="text-xs text-muted-foreground">{m.meal_time?.slice(0, 5)}</span>
                    <Badge variant="outline" className={`text-[10px] ${proc.color}`}>{proc.label}</Badge>
                  </div>
                  <p className="text-sm font-medium mt-1">{m.description}</p>
                  {m.quantity && <p className="text-xs text-muted-foreground">{m.quantity}</p>}
                </div>
                <Button size="icon" variant="ghost" onClick={() => deleteMeal(m.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>

              <div className="grid grid-cols-5 gap-1 text-center text-[10px]">
                <div><span className="font-bold">{m.calories}</span> kcal</div>
                <div><span className="font-bold">{Number(m.protein || 0).toFixed(0)}</span>g prot</div>
                <div><span className="font-bold">{Number(m.carbs || 0).toFixed(0)}</span>g carbs</div>
                <div><span className="font-bold">{Number(m.fat || 0).toFixed(0)}</span>g gord</div>
                <div><span className="font-bold">{Number(m.fiber || 0).toFixed(0)}</span>g fib</div>
              </div>

              <div className="flex gap-2 flex-wrap">
                <Badge variant="secondary" className="text-[10px]">Saciedade: {satiety}</Badge>
                <Badge variant="secondary" className={`text-[10px] ${glyc.color}`}>IG: {glyc.label}</Badge>
              </div>

              {m.notes && <p className="text-xs text-muted-foreground italic">{m.notes}</p>}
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
