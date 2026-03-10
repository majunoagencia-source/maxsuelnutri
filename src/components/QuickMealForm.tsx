import { useState, useEffect, useMemo, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, X, Search, Camera, Share2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { foodDatabase, findFood, calculateNutrition, FoodItem } from "@/lib/foodDatabase";
import { MacroPieChart } from "@/components/charts/MacroPieChart";
import { MacroBarChart } from "@/components/charts/MacroBarChart";
import { ShareToFeedButton } from "@/components/ShareToFeedButton";
import { compressImage } from "@/lib/imageCompression";

const mealTypeLabels: Record<string, string> = {
  breakfast: "☕ Café da manhã", lunch: "🍛 Almoço", dinner: "🍽️ Jantar", snack: "🍎 Lanche",
};

const unitOptions = [
  { value: "g", label: "gramas" }, { value: "unidade", label: "unidade" },
  { value: "porção", label: "porção" }, { value: "colher", label: "colher" },
  { value: "xícara", label: "xícara" }, { value: "fatia", label: "fatia" },
];

interface IngredientEntry {
  id: string; name: string; matchedFood: FoodItem | null; quantity: string; unit: string;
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
  const [suggestions, setSuggestions] = useState<FoodItem[]>([]);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [lastSummary, setLastSummary] = useState<{ calories: number; protein: number; carbs: number; fat: number; fiber: number; items: string[]; photoUrl: string | null } | null>(null);

  // Photo state
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const photoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const active = ingredients.find(i => i.id === activeId);
    if (!active) { setSuggestions([]); return; }
    const q = active.name.toLowerCase().trim();
    if (q.length < 2) { setSuggestions([]); return; }
    setSuggestions(foodDatabase.filter(f =>
      f.name.toLowerCase().includes(q) || f.aliases.some(a => a.includes(q) || q.includes(a))
    ).slice(0, 5));
  }, [ingredients, activeId]);

  const updateIng = (id: string, u: Partial<IngredientEntry>) => setIngredients(p => p.map(i => i.id === id ? { ...i, ...u } : i));
  const removeIng = (id: string) => setIngredients(p => p.length <= 1 ? p : p.filter(i => i.id !== id));

  const totals = useMemo(() => {
    let cal = 0, p = 0, c = 0, f = 0, fi = 0;
    for (const ing of ingredients) {
      if (!ing.matchedFood) continue;
      const n = calculateNutrition(ing.matchedFood, parseFloat(ing.quantity) || 1, ing.unit);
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
        const n = calculateNutrition(ing.matchedFood, qty, ing.unit);
        totalCal += n.calories; totalP += n.protein; totalC += n.carbs; totalF += n.fat; totalFi += n.fiber;
        qtyParts.push(`${ing.name}: ${qty} ${ing.unit} (~${n.grams}g)`);
      } else {
        qtyParts.push(`${ing.name}: ${qty} ${ing.unit}`);
      }
    }

    // Upload photo if selected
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
                <div className="relative flex-1">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                  <Input placeholder="Alimento..." value={ing.name}
                    onChange={e => { updateIng(ing.id, { name: e.target.value, matchedFood: findFood(e.target.value) }); setActiveId(ing.id); }}
                    onFocus={() => setActiveId(ing.id)}
                    className="pl-7 h-8 text-sm" />
                  {activeId === ing.id && suggestions.length > 0 && (
                    <div className="absolute z-20 top-full mt-1 w-full bg-card border rounded-lg shadow-lg max-h-32 overflow-y-auto">
                      {suggestions.map(s => (
                        <button key={s.name} onClick={() => { updateIng(ing.id, { name: s.name, matchedFood: s, quantity: "1", unit: "porção" }); setActiveId(null); }}
                          className="w-full text-left px-2.5 py-1.5 hover:bg-secondary text-xs border-b last:border-0">
                          <span className="font-medium">{s.name}</span>
                          <span className="text-muted-foreground ml-1">{s.calories}kcal</span>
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
                  <Badge variant="secondary" className="text-[9px]">{calculateNutrition(ing.matchedFood, parseFloat(ing.quantity) || 1, ing.unit).calories} kcal</Badge>
                  <Badge variant="secondary" className="text-[9px]">P:{calculateNutrition(ing.matchedFood, parseFloat(ing.quantity) || 1, ing.unit).protein.toFixed(0)}g</Badge>
                </div>
              )}
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => setIngredients(p => [...p, newIng()])} className="w-full gap-1 text-xs">
            <Plus className="h-3 w-3" /> Ingrediente
          </Button>

          {/* Photo section */}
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
          <input ref={photoRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhotoSelect} />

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

      <Dialog open={summaryOpen} onOpenChange={setSummaryOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="text-base">✅ Refeição Registrada!</DialogTitle></DialogHeader>
          {lastSummary && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">{mealTypeLabels[mealType]}: <span className="font-medium text-foreground">{lastSummary.items.join(", ")}</span></p>

              {lastSummary.photoUrl && (
                <img src={lastSummary.photoUrl} alt="Refeição" className="w-full max-h-40 object-contain rounded-lg bg-muted/30" />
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

              {/* Share to community */}
              <ShareToFeedButton
                activityType="meal"
                defaultContent={`${mealTypeLabels[mealType]}: ${lastSummary.items.join(", ")} 🔥 ${lastSummary.calories} kcal`}
                metadata={{ calories: lastSummary.calories, protein: lastSummary.protein, carbs: lastSummary.carbs, fat: lastSummary.fat }}
                photoUrl={lastSummary.photoUrl}
                variant="outline"
                size="default"
              />

              <Button variant="outline" className="w-full" onClick={() => setSummaryOpen(false)}>Fechar</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
