import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Apple, Beef, Wheat, Droplet, Leaf } from "lucide-react";
import { Badge } from "@/components/ui/badge";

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

interface Meal {
  id: string;
  meal_type: string;
  description: string | null;
  quantity: string;
  meal_time: string;
  notes: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  processing_level: string;
  glycemic_impact: string;
}

export default function Nutrition() {
  const { user } = useAuth();
  const { toast } = useToast();
  const today = new Date().toISOString().split("T")[0];

  const [meals, setMeals] = useState<Meal[]>([]);
  const [mealType, setMealType] = useState("lunch");
  const [desc, setDesc] = useState("");
  const [quantity, setQuantity] = useState("");
  const [mealTime, setMealTime] = useState("12:00");
  const [notes, setNotes] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [fiber, setFiber] = useState("");
  const [processing, setProcessing] = useState("natural");
  const [glycemic, setGlycemic] = useState("low");

  const loadMeals = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("meals")
      .select("*")
      .eq("user_id", user.id)
      .eq("meal_date", today)
      .order("created_at");
    if (data) setMeals(data as Meal[]);
  }, [user, today]);

  useEffect(() => { loadMeals(); }, [loadMeals]);

  const addMeal = async () => {
    if (!user || !desc.trim()) return;
    const cal = parseInt(calories) || 0;
    const p = parseFloat(protein) || 0;
    const c = parseFloat(carbs) || 0;
    const f = parseFloat(fat) || 0;
    const fi = parseFloat(fiber) || 0;

    const { error } = await supabase.from("meals").insert({
      user_id: user.id,
      meal_date: today,
      meal_type: mealType,
      description: desc.trim().substring(0, 200),
      quantity: quantity.trim().substring(0, 100),
      meal_time: mealTime,
      notes: notes.trim().substring(0, 500),
      calories: cal,
      protein: p,
      carbs: c,
      fat: f,
      fiber: fi,
      processing_level: processing,
      glycemic_impact: glycemic,
    });
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      setDesc(""); setQuantity(""); setNotes(""); setCalories(""); setProtein(""); setCarbs(""); setFat(""); setFiber("");
      loadMeals();
    }
  };

  const deleteMeal = async (id: string) => {
    await supabase.from("meals").delete().eq("id", id);
    loadMeals();
  };

  // Totals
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
    const p = Number(m.protein || 0);
    const fi = Number(m.fiber || 0);
    if (p >= 20 && fi >= 5) return "Alta";
    if (p >= 10 || fi >= 3) return "Média";
    return "Baixa";
  };

  const energyDensity = (m: Meal) => {
    if (!m.calories || !m.quantity) return null;
    const grams = parseFloat(m.quantity);
    if (!grams || grams <= 0) return null;
    const density = m.calories / grams;
    if (density <= 1) return "Baixa";
    if (density <= 2.5) return "Média";
    return "Alta";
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
          <Input placeholder="Alimento ou prato" value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={200} />
          <Input placeholder="Quantidade (ex: 150g, 1 porção)" value={quantity} onChange={(e) => setQuantity(e.target.value)} maxLength={100} />

          <div className="grid grid-cols-3 gap-2">
            <Input type="number" placeholder="kcal" value={calories} onChange={(e) => setCalories(e.target.value)} />
            <Input type="number" placeholder="Proteína (g)" value={protein} onChange={(e) => setProtein(e.target.value)} />
            <Input type="number" placeholder="Carbos (g)" value={carbs} onChange={(e) => setCarbs(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Input type="number" placeholder="Gordura (g)" value={fat} onChange={(e) => setFat(e.target.value)} />
            <Input type="number" placeholder="Fibras (g)" value={fiber} onChange={(e) => setFiber(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Processamento</label>
              <Select value={processing} onValueChange={setProcessing}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(processingLabels).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Impacto glicêmico</label>
              <Select value={glycemic} onValueChange={setGlycemic}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(glycemicLabels).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Textarea placeholder="Observações (opcional)" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={500} />

          <Button onClick={addMeal} className="w-full" disabled={!desc.trim()}>
            <Plus className="h-4 w-4 mr-1" /> Adicionar Refeição
          </Button>
        </CardContent>
      </Card>

      {/* Meals list with analysis */}
      {meals.map((m) => {
        const satiety = estimateSatiety(m);
        const density = energyDensity(m);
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

              {/* Macros bar */}
              <div className="grid grid-cols-5 gap-1 text-center text-[10px]">
                <div><span className="font-bold">{m.calories}</span> kcal</div>
                <div><span className="font-bold">{Number(m.protein || 0).toFixed(0)}</span>g prot</div>
                <div><span className="font-bold">{Number(m.carbs || 0).toFixed(0)}</span>g carbs</div>
                <div><span className="font-bold">{Number(m.fat || 0).toFixed(0)}</span>g gord</div>
                <div><span className="font-bold">{Number(m.fiber || 0).toFixed(0)}</span>g fib</div>
              </div>

              {/* Analysis badges */}
              <div className="flex gap-2 flex-wrap">
                <Badge variant="secondary" className="text-[10px]">Saciedade: {satiety}</Badge>
                <Badge variant="secondary" className={`text-[10px] ${glyc.color}`}>IG: {glyc.label}</Badge>
                {density && <Badge variant="secondary" className="text-[10px]">Densidade: {density}</Badge>}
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
