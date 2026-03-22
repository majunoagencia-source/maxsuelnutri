import { useState, useCallback, useMemo, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, X, Search, Loader2, ChefHat, Check } from "lucide-react";

interface FoodResult {
  id: string;
  name: string;
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  fiber_per_100g: number;
}

interface RecipeIngredient {
  uid: string;
  food: FoodResult | null;
  name: string;
  quantity_g: number;
}

let _uid = 0;
const makeIng = (): RecipeIngredient => ({ uid: String(++_uid), food: null, name: "", quantity_g: 100 });

interface RecipeBuilderProps {
  onClose: () => void;
  onSaved?: () => void;
  initialName?: string;
}

export function RecipeBuilder({ onClose, onSaved, initialName = "" }: RecipeBuilderProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [recipeName, setRecipeName] = useState(initialName);
  const [servings, setServings] = useState(1);
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([makeIng()]);
  const [activeUid, setActiveUid] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<FoodResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const searchFoods = useCallback(async (query: string) => {
    if (query.trim().length < 2) { setSuggestions([]); return; }
    setSearching(true);
    const { data } = await supabase
      .from("foods")
      .select("id, name, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fiber_per_100g")
      .ilike("name", `%${query.trim()}%`)
      .limit(15);
    setSuggestions(data || []);
    setSearching(false);
  }, []);

  const handleNameChange = (uid: string, value: string) => {
    setIngredients(p => p.map(i => i.uid === uid ? { ...i, name: value, food: null } : i));
    setActiveUid(uid);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => searchFoods(value), 300);
  };

  const selectFood = (uid: string, food: FoodResult) => {
    setIngredients(p => p.map(i => i.uid === uid ? { ...i, food, name: food.name } : i));
    setActiveUid(null);
    setSuggestions([]);
  };

  const totals = useMemo(() => {
    let cal = 0, p = 0, c = 0, f = 0, fi = 0, weight = 0;
    for (const ing of ingredients) {
      if (!ing.food) continue;
      const factor = ing.quantity_g / 100;
      cal += ing.food.calories_per_100g * factor;
      p += ing.food.protein_per_100g * factor;
      c += ing.food.carbs_per_100g * factor;
      f += ing.food.fat_per_100g * factor;
      fi += ing.food.fiber_per_100g * factor;
      weight += ing.quantity_g;
    }
    const s = servings || 1;
    return {
      total: { cal: Math.round(cal), protein: +p.toFixed(1), carbs: +c.toFixed(1), fat: +f.toFixed(1), fiber: +fi.toFixed(1), weight },
      perServing: { cal: Math.round(cal / s), protein: +(p / s).toFixed(1), carbs: +(c / s).toFixed(1), fat: +(f / s).toFixed(1), fiber: +(fi / s).toFixed(1) },
    };
  }, [ingredients, servings]);

  const canSave = recipeName.trim().length > 0 && ingredients.some(i => i.food);

  const handleSave = async () => {
    if (!user || !canSave) return;
    setSaving(true);
    try {
      const ps = totals.perServing;
      const { data: recipe, error } = await supabase.from("user_recipes").insert({
        user_id: user.id,
        name: recipeName.trim(),
        total_weight_g: totals.total.weight,
        servings,
        calories_per_serving: ps.cal,
        protein_per_serving: ps.protein,
        carbs_per_serving: ps.carbs,
        fat_per_serving: ps.fat,
        fiber_per_serving: ps.fiber,
        status: "private",
      }).select("id").single();

      if (error) throw error;

      const ingRows = ingredients.filter(i => i.food).map(i => ({
        recipe_id: recipe.id,
        food_id: i.food!.id,
        food_name: i.food!.name,
        quantity_g: i.quantity_g,
      }));

      if (ingRows.length > 0) {
        await supabase.from("user_recipe_ingredients").insert(ingRows);
      }

      toast({ title: "✅ Receita salva!", description: `${recipeName} — ${ps.cal} kcal por porção` });
      onSaved?.();
      onClose();
    } catch (e: any) {
      toast({ title: "Erro", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={() => onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ChefHat className="h-5 w-5 text-primary" /> Montar Receita
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <Input placeholder="Nome da receita (ex: Arroz com frango)" value={recipeName}
            onChange={e => setRecipeName(e.target.value)} />

          <div className="flex gap-2 items-center">
            <span className="text-sm text-muted-foreground whitespace-nowrap">Rende:</span>
            <Input type="number" min={1} max={20} value={servings}
              onChange={e => setServings(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-20" />
            <span className="text-sm text-muted-foreground">porções</span>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground">Ingredientes</p>
            {ingredients.map((ing, idx) => (
              <div key={ing.uid} className="rounded-lg border bg-muted/30 p-2.5 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-muted-foreground w-4">{idx + 1}.</span>
                  <div className="relative flex-1">
                    <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                    <Input placeholder="Buscar ingrediente..." value={ing.name}
                      onChange={e => handleNameChange(ing.uid, e.target.value)}
                      onFocus={() => { setActiveUid(ing.uid); if (ing.name.length >= 2) searchFoods(ing.name); }}
                      className="pl-7 h-8 text-sm" />
                    {activeUid === ing.uid && (suggestions.length > 0 || searching) && (
                      <div className="absolute z-30 top-full mt-1 w-full bg-card border rounded-lg shadow-lg max-h-40 overflow-y-auto">
                        {searching && <div className="flex items-center justify-center gap-2 py-3 text-xs text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" /> Buscando...</div>}
                        {!searching && suggestions.map(s => (
                          <button key={s.id} onClick={() => selectFood(ing.uid, s)}
                            className="w-full text-left px-2.5 py-2 hover:bg-secondary text-xs border-b last:border-0">
                            <div className="font-medium">{s.name}</div>
                            <div className="text-muted-foreground">{s.calories_per_100g} kcal/100g • P: {s.protein_per_100g}g</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {ingredients.length > 1 && (
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setIngredients(p => p.filter(i => i.uid !== ing.uid))}>
                      <X className="h-3 w-3 text-destructive" />
                    </Button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Input type="number" min={1} value={ing.quantity_g}
                    onChange={e => setIngredients(p => p.map(i => i.uid === ing.uid ? { ...i, quantity_g: parseFloat(e.target.value) || 0 } : i))}
                    className="w-24 h-7 text-xs" />
                  <span className="text-xs text-muted-foreground">gramas</span>
                  {ing.food && (
                    <Badge variant="secondary" className="text-[9px] ml-auto">
                      {Math.round(ing.food.calories_per_100g * ing.quantity_g / 100)} kcal
                    </Badge>
                  )}
                </div>
              </div>
            ))}
            <Button variant="outline" size="sm" className="w-full gap-1 text-xs"
              onClick={() => setIngredients(p => [...p, makeIng()])}>
              <Plus className="h-3 w-3" /> Ingrediente
            </Button>
          </div>

          {totals.total.cal > 0 && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 space-y-2">
              <p className="text-xs font-semibold text-primary">📊 Resultado por porção ({servings})</p>
              <div className="grid grid-cols-5 gap-1 text-center">
                {[
                  { label: "Cal", value: totals.perServing.cal, unit: "kcal" },
                  { label: "P", value: totals.perServing.protein, unit: "g" },
                  { label: "C", value: totals.perServing.carbs, unit: "g" },
                  { label: "G", value: totals.perServing.fat, unit: "g" },
                  { label: "F", value: totals.perServing.fiber, unit: "g" },
                ].map(t => (
                  <div key={t.label} className="bg-muted/50 rounded p-1.5">
                    <p className="text-sm font-bold">{t.value}</p>
                    <p className="text-[8px] text-muted-foreground">{t.label} ({t.unit})</p>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-muted-foreground text-center">
                Total: {totals.total.cal} kcal • Peso: {totals.total.weight}g
              </p>
            </div>
          )}

          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={onClose}>Cancelar</Button>
            <Button className="flex-1 gap-1" disabled={!canSave || saving} onClick={handleSave}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Salvar Receita
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
