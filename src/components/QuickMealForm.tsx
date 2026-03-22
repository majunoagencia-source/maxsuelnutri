import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, X, Search, Camera, Loader2, Share2, ChefHat, Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MacroPieChart } from "@/components/charts/MacroPieChart";
import { MacroBarChart } from "@/components/charts/MacroBarChart";
import { ShareToFeedButton } from "@/components/ShareToFeedButton";
import { compressImage } from "@/lib/imageCompression";
import { MealShareCard } from "@/components/meal/MealShareCard";
import { RecipeBuilder } from "@/components/RecipeBuilder";
import { RegisterFoodForm } from "@/components/RegisterFoodForm";


const mealTypeLabels: Record<string, string> = {
  breakfast: "☕ Café da manhã", lunch: "🍛 Almoço", dinner: "🍽️ Jantar", snack: "🍎 Lanche",
};

const unitOptions = [
  { value: "g", label: "gramas" }, { value: "unidade", label: "unidade" },
  { value: "porção", label: "porção" }, { value: "colher", label: "colher" },
  { value: "xícara", label: "xícara" }, { value: "fatia", label: "fatia" },
];

interface SupabaseFood {
  id: string;
  name: string;
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  fiber_per_100g: number;
  base_portion_g: number;
  processing_level: string;
  glycemic_impact: string;
}

interface IngredientEntry {
  id: string;
  name: string;
  matchedFood: SupabaseFood | null;
  quantity: string;
  unit: string;
}

function calcNutrition(food: SupabaseFood, qty: number, unit: string) {
  const unitToGrams: Record<string, number> = {
    g: 1, kg: 1000, ml: 1, l: 1000,
    unidade: -1, "porção": -1, porcao: -1,
    colher: 15, "colher de sopa": 15, "colher de chá": 5,
    "xícara": 240, xicara: 240, fatia: 30, copo: 250,
  };
  const conv = unitToGrams[unit.toLowerCase().trim()];
  let grams: number;
  if (conv === undefined) grams = qty;
  else if (conv === -1) grams = qty * food.base_portion_g;
  else grams = qty * conv;
  const factor = grams / 100;
  return {
    calories: Math.round(food.calories_per_100g * factor),
    protein: parseFloat((food.protein_per_100g * factor).toFixed(1)),
    carbs: parseFloat((food.carbs_per_100g * factor).toFixed(1)),
    fat: parseFloat((food.fat_per_100g * factor).toFixed(1)),
    fiber: parseFloat((food.fiber_per_100g * factor).toFixed(1)),
    grams: Math.round(grams),
  };
}

let counter = 0;
const newIng = (): IngredientEntry => ({ id: String(++counter), name: "", matchedFood: null, quantity: "1", unit: "porção" });

export function QuickMealForm({ onMealAdded }: { onMealAdded?: () => void }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const today = new Date().toISOString().split("T")[0];

  const [mealType, setMealType] = useState("lunch");
  const [mealTime, setMealTime] = useState("12:00");
  const [ingredients, setIngredients] = useState<IngredientEntry[]>([newIng()]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<SupabaseFood[]>([]);
  const [searching, setSearching] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [lastSummary, setLastSummary] = useState<{ calories: number; protein: number; carbs: number; fat: number; fiber: number; items: string[]; photoUrl: string | null } | null>(null);
  const [showMealCard, setShowMealCard] = useState(false);
  const [showRecipeBuilder, setShowRecipeBuilder] = useState(false);
  const [showFoodForm, setShowFoodForm] = useState(false);
  const [lastSearchTerm, setLastSearchTerm] = useState("");
  const [noResults, setNoResults] = useState(false);

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const photoRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Search Supabase with debounce
  const searchFoods = useCallback(async (query: string) => {
    const q = query.trim();
    if (q.length < 2) { setSuggestions([]); setSearching(false); setNoResults(false); return; }
    setSearching(true);
    setNoResults(false);
    try {
      const { data, error } = await supabase
        .from("foods")
        .select("id, name, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fiber_per_100g, base_portion_g, processing_level, glycemic_impact")
        .ilike("name", `%${q}%`)
        .limit(20);

      if (error || !data) { setSuggestions([]); setNoResults(true); return; }

      const lower = q.toLowerCase();
      const sorted = data.sort((a, b) => {
        const aName = a.name.toLowerCase();
        const bName = b.name.toLowerCase();
        const aExact = aName === lower ? 0 : 1;
        const bExact = bName === lower ? 0 : 1;
        if (aExact !== bExact) return aExact - bExact;
        const aStarts = aName.startsWith(lower) ? 0 : 1;
        const bStarts = bName.startsWith(lower) ? 0 : 1;
        if (aStarts !== bStarts) return aStarts - bStarts;
        return aName.localeCompare(bName);
      });

      setSuggestions(sorted);
      setLastSearchTerm(q);
      if (sorted.length === 0) {
        setNoResults(true);
        // Log search miss
        if (user) {
          supabase.from("search_misses" as any).insert({ user_id: user.id, search_term: q } as any).then(() => {});
        }
      }
    } catch {
      setSuggestions([]);
      setNoResults(true);
    } finally {
      setSearching(false);
    }
  }, [user]);

  const handleNameChange = useCallback((id: string, value: string) => {
    setIngredients(p => p.map(i => i.id === id ? { ...i, name: value, matchedFood: null } : i));
    setActiveId(id);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => searchFoods(value), 300);
  }, [searchFoods]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setActiveId(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const updateIng = (id: string, u: Partial<IngredientEntry>) => setIngredients(p => p.map(i => i.id === id ? { ...i, ...u } : i));
  const removeIng = (id: string) => setIngredients(p => p.length <= 1 ? p : p.filter(i => i.id !== id));

  const totals = useMemo(() => {
    let cal = 0, p = 0, c = 0, f = 0, fi = 0;
    for (const ing of ingredients) {
      if (!ing.matchedFood) continue;
      const n = calcNutrition(ing.matchedFood, parseFloat(ing.quantity) || 1, ing.unit);
      cal += n.calories; p += n.protein; c += n.carbs; f += n.fat; fi += n.fiber;
    }
    return { calories: cal, protein: p, carbs: c, fat: f, fiber: fi };
  }, [ingredients]);

  const hasValid = ingredients.some(i => i.name.trim().length > 0);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file);
      setPhotoFile(compressed);
      setPhotoPreview(URL.createObjectURL(compressed));
    } catch {
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async () => {
    if (!user || !hasValid) return;
    setUploading(true);
    const items: string[] = [];
    let totalCal = 0, totalP = 0, totalC = 0, totalF = 0, totalFi = 0;
    const qtyParts: string[] = [];
    for (const ing of ingredients) {
      if (!ing.name.trim()) continue;
      items.push(ing.name.trim());
      const qty = parseFloat(ing.quantity) || 1;
      if (ing.matchedFood) {
        const n = calcNutrition(ing.matchedFood, qty, ing.unit);
        totalCal += n.calories; totalP += n.protein; totalC += n.carbs; totalF += n.fat; totalFi += n.fiber;
        qtyParts.push(`${ing.name}: ${qty} ${ing.unit} (~${n.grams}g)`);
      } else {
        qtyParts.push(`${ing.name}: ${qty} ${ing.unit}`);
      }
    }

    let photoUrl: string | null = null;
    if (photoFile) {
      const ext = photoFile.name.split(".").pop() || "webp";
      const path = `${user.id}/meal-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("meal-photos").upload(path, photoFile);
      if (!upErr) {
        const { data: urlData } = supabase.storage.from("meal-photos").getPublicUrl(path);
        photoUrl = urlData.publicUrl;
      }
    }

    const { error } = await supabase.from("meals").insert({
      user_id: user.id, meal_date: today, meal_type: mealType,
      description: items.join(", "), quantity: qtyParts.join(" | "),
      meal_time: mealTime, calories: totalCal, protein: totalP,
      carbs: totalC, fat: totalF, fiber: totalFi,
      processing_level: "natural", glycemic_impact: "low",
      photo_url: photoUrl,
    });
    setUploading(false);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      setLastSummary({ calories: totalCal, protein: totalP, carbs: totalC, fat: totalF, fiber: totalFi, items, photoUrl });
      setSummaryOpen(true);
      setIngredients([newIng()]);
      setPhotoFile(null);
      setPhotoPreview(null);
      onMealAdded?.();
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">🍎 Registrar Refeição Rápida</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Select value={mealType} onValueChange={setMealType}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(mealTypeLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input type="time" value={mealTime} onChange={e => setMealTime(e.target.value)} className="h-9 text-sm" />
          </div>

          {ingredients.map((ing, idx) => (
            <div key={ing.id} className="rounded-lg border bg-muted/30 p-2.5 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-muted-foreground w-4 shrink-0">{idx + 1}.</span>
                <div className="relative flex-1" ref={activeId === ing.id ? dropdownRef : undefined}>
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                  <Input placeholder="Buscar alimento..." value={ing.name}
                    onChange={e => handleNameChange(ing.id, e.target.value)}
                    onFocus={() => { setActiveId(ing.id); if (ing.name.trim().length >= 2) searchFoods(ing.name); }}
                    className="pl-7 h-8 text-sm" />
                  {activeId === ing.id && (suggestions.length > 0 || searching || (ing.name.trim().length >= 2 && !searching)) && (
                    <div className="absolute z-20 top-full mt-1 w-full bg-card border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                      {searching && (
                        <div className="flex items-center justify-center gap-2 py-3 text-xs text-muted-foreground">
                          <Loader2 className="h-3 w-3 animate-spin" /> Buscando...
                        </div>
                      )}
                      {!searching && suggestions.length === 0 && ing.name.trim().length >= 2 && (
                        <div className="py-3 px-2.5 space-y-2">
                          <p className="text-xs text-muted-foreground text-center">Não encontrou "{ing.name.trim()}"?</p>
                          <div className="flex gap-1.5">
                            <button onClick={() => { setActiveId(null); setShowRecipeBuilder(true); }}
                              className="flex-1 flex items-center justify-center gap-1 text-[10px] py-1.5 rounded bg-primary/10 text-primary hover:bg-primary/20 transition-colors">
                              <ChefHat className="h-3 w-3" /> Montar Receita
                            </button>
                            <button onClick={() => { setActiveId(null); setShowFoodForm(true); }}
                              className="flex-1 flex items-center justify-center gap-1 text-[10px] py-1.5 rounded bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors">
                              <Package className="h-3 w-3" /> Cadastrar Alimento
                            </button>
                          </div>
                        </div>
                      )}
                      {!searching && suggestions.map(s => (
                        <button key={s.id} onClick={() => {
                          updateIng(ing.id, { name: s.name, matchedFood: s, quantity: "1", unit: "porção" });
                          setActiveId(null);
                          setSuggestions([]);
                        }}
                          className="w-full text-left px-2.5 py-2 hover:bg-secondary text-xs border-b last:border-0 transition-colors">
                          <div className="font-medium">{s.name}</div>
                          <div className="text-muted-foreground">
                            {s.calories_per_100g} kcal • P: {s.protein_per_100g}g
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {ingredients.length > 1 && (
                  <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => removeIng(ing.id)}>
                    <X className="h-3 w-3 text-destructive" />
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <Input type="number" step="0.5" min="0.5" value={ing.quantity}
                  onChange={e => updateIng(ing.id, { quantity: e.target.value })} className="h-7 text-xs" />
                <Select value={ing.unit} onValueChange={v => updateIng(ing.id, { unit: v })}>
                  <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{unitOptions.map(u => <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {ing.matchedFood && (
                <div className="flex gap-1 flex-wrap">
                  <Badge variant="secondary" className="text-[9px]">{calcNutrition(ing.matchedFood, parseFloat(ing.quantity) || 1, ing.unit).calories} kcal</Badge>
                  <Badge variant="secondary" className="text-[9px]">P:{calcNutrition(ing.matchedFood, parseFloat(ing.quantity) || 1, ing.unit).protein.toFixed(0)}g</Badge>
                </div>
              )}
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => setIngredients(p => [...p, newIng()])} className="w-full gap-1 text-xs">
            <Plus className="h-3 w-3" /> Ingrediente
          </Button>

          {photoPreview ? (
            <div className="relative rounded-lg overflow-hidden bg-muted/30">
              <img src={photoPreview} alt="Foto da refeição" className="w-full max-h-48 object-contain mx-auto" />
              <Button size="icon" variant="destructive" className="absolute top-1 right-1 h-6 w-6"
                onClick={() => { setPhotoFile(null); setPhotoPreview(null); }}>
                <X className="h-3 w-3" />
              </Button>
            </div>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={() => photoRef.current?.click()} className="w-full gap-1.5 text-xs">
              <Camera className="h-3.5 w-3.5" /> Adicionar foto da refeição
            </Button>
          )}
          <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoSelect} />

          {totals.calories > 0 && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-2 text-center">
              <span className="text-xs text-muted-foreground">Total: </span>
              <span className="font-bold text-sm text-primary">{totals.calories} kcal</span>
            </div>
          )}

          <Button onClick={handleSave} className="w-full" size="sm" disabled={!hasValid || uploading}>
            <Plus className="h-3.5 w-3.5 mr-1" /> {uploading ? "Salvando..." : "Registrar"}
          </Button>
        </CardContent>
      </Card>

      <Dialog open={summaryOpen} onOpenChange={(v) => { setSummaryOpen(v); if (!v) setShowMealCard(false); }}>
        <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="text-base">✅ Refeição Registrada!</DialogTitle></DialogHeader>
          {lastSummary && !showMealCard && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">{mealTypeLabels[mealType]}: <span className="font-medium text-foreground">{lastSummary.items.join(", ")}</span></p>

              {lastSummary.photoUrl && (
                <div className="w-full aspect-square overflow-hidden rounded-lg bg-muted/20">
                  <img src={lastSummary.photoUrl} alt="Refeição" className="w-full h-full object-cover rounded-lg" />
                </div>
              )}

              <div className="grid grid-cols-5 gap-1 text-center">
                {[
                  { label: "Cal", value: lastSummary.calories, unit: "kcal" },
                  { label: "P", value: `${lastSummary.protein.toFixed(0)}`, unit: "g" },
                  { label: "C", value: `${lastSummary.carbs.toFixed(0)}`, unit: "g" },
                  { label: "G", value: `${lastSummary.fat.toFixed(0)}`, unit: "g" },
                  { label: "F", value: `${lastSummary.fiber.toFixed(0)}`, unit: "g" },
                ].map(t => (
                  <div key={t.label} className="bg-muted/50 rounded p-1.5">
                    <p className="text-sm font-bold">{t.value}</p>
                    <p className="text-[8px] text-muted-foreground">{t.unit}</p>
                  </div>
                ))}
              </div>
              <MacroPieChart protein={lastSummary.protein} carbs={lastSummary.carbs} fat={lastSummary.fat} size={100} />
              <MacroBarChart protein={lastSummary.protein} carbs={lastSummary.carbs} fat={lastSummary.fat} fiber={lastSummary.fiber} calories={lastSummary.calories} />

              <div className="grid grid-cols-2 gap-2">
                <ShareToFeedButton
                  activityType="meal"
                  defaultContent={`${mealTypeLabels[mealType]}: ${lastSummary.items.join(", ")} 🔥 ${lastSummary.calories} kcal`}
                  metadata={{ calories: lastSummary.calories, protein: lastSummary.protein, carbs: lastSummary.carbs, fat: lastSummary.fat }}
                  photoUrl={lastSummary.photoUrl}
                  variant="outline"
                  size="default"
                />
                <Button variant="outline" className="gap-1.5" onClick={() => setShowMealCard(true)}>
                  <Share2 className="h-4 w-4" /> Card visual
                </Button>
              </div>

              <Button variant="outline" className="w-full" onClick={() => setSummaryOpen(false)}>Fechar</Button>
            </div>
          )}
          {lastSummary && showMealCard && (
            <MealShareCard
              mealType={mealType}
              items={lastSummary.items}
              calories={lastSummary.calories}
              protein={lastSummary.protein}
              carbs={lastSummary.carbs}
              fat={lastSummary.fat}
              photoUrl={lastSummary.photoUrl}
              onClose={() => setShowMealCard(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      {showRecipeBuilder && (
        <RecipeBuilder
          onClose={() => setShowRecipeBuilder(false)}
          onSaved={onMealAdded}
          initialName={lastSearchTerm}
        />
      )}
      {showFoodForm && (
        <RegisterFoodForm
          onClose={() => setShowFoodForm(false)}
          onSaved={onMealAdded}
          initialName={lastSearchTerm}
        />
      )}
    </>
  );
}
