import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { logAdminAction } from "@/lib/adminLogger";
import { Switch } from "@/components/ui/switch";
import { Bot, Send, Loader2, CheckCircle, Copy, ImagePlus, X, Pencil, Save } from "lucide-react";

interface ParsedFood {
  name: string;
  category: string;
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  fiber_per_100g: number;
  processing_level: string;
  glycemic_impact: string;
  tags: string[];
}

interface ParsedRecipe {
  recipe: {
    title: string;
    description: string;
    servings: number;
    prep_time_minutes: number;
    calories_per_serving: number;
    protein_per_serving: number;
    carbs_per_serving: number;
    fat_per_serving: number;
    category: string;
    goal: string;
    published?: boolean;
  };
  ingredients: { name: string; quantity: number; unit: string }[];
  steps: { instruction: string }[];
}

export default function AdminAI() {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState("food");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState("");
  const [parsedFoods, setParsedFoods] = useState<ParsedFood[]>([]);
  const [parsedRecipe, setParsedRecipe] = useState<ParsedRecipe | null>(null);
  const [recipeImageUrl, setRecipeImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const processInput = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setResult("");
    setParsedFoods([]);
    setParsedRecipe(null);

    try {
      const { data, error } = await supabase.functions.invoke("admin-ai-assistant", {
        body: { input: input.trim(), mode },
      });

      if (error) throw error;

      if (data?.result) setResult(data.result);
      if (data?.foods && Array.isArray(data.foods)) setParsedFoods(data.foods);
      if (data?.parsedRecipe) setParsedRecipe(data.parsedRecipe);
    } catch (e: any) {
      toast({ title: "Erro", description: e.message || "Falha ao processar", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const uploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    setUploading(true);
    const file = e.target.files[0];
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("recipe-images").upload(path, file, {
      cacheControl: "3600",
      upsert: false,
    });
    if (error) {
      console.error("Upload error:", error);
      toast({ title: "Erro no upload", description: error.message, variant: "destructive" });
      setUploading(false);
      return;
    }
    const { data } = supabase.storage.from("recipe-images").getPublicUrl(path);
    setRecipeImageUrl(data.publicUrl);
    toast({ title: "📷 Foto enviada!" });
    setUploading(false);
  };

  const saveRecipe = async () => {
    if (!parsedRecipe) return;
    setSaving(true);

    try {
      const r = parsedRecipe.recipe;
      const { data: recipeData, error: recipeError } = await supabase.from("recipes").insert({
        title: r.title,
        description: r.description || "",
        servings: r.servings || 1,
        prep_time_minutes: r.prep_time_minutes || 0,
        calories_per_serving: r.calories_per_serving || 0,
        protein_per_serving: r.protein_per_serving || 0,
        carbs_per_serving: r.carbs_per_serving || 0,
        fat_per_serving: r.fat_per_serving || 0,
        category: r.category || "geral",
        goal: r.goal || "geral",
        image_url: recipeImageUrl || null,
        published: r.published || false,
      }).select("id").single();

      if (recipeError) throw recipeError;
      const recipeId = recipeData.id;

      if (parsedRecipe.ingredients?.length > 0) {
        await supabase.from("recipe_ingredients").insert(
          parsedRecipe.ingredients.map((ing, i) => ({
            recipe_id: recipeId,
            name: ing.name,
            quantity: ing.quantity || 0,
            unit: ing.unit || "g",
            position: i,
          }))
        );
      }

      if (parsedRecipe.steps?.length > 0) {
        await supabase.from("recipe_steps").insert(
          parsedRecipe.steps.map((s, i) => ({
            recipe_id: recipeId,
            step_number: i + 1,
            instruction: s.instruction,
          }))
        );
      }

      await logAdminAction("create", "recipe", recipeId, { title: r.title, via: "ai_assistant" });

      toast({ title: "✅ Receita cadastrada!", description: `"${r.title}" salva como rascunho. Edite em Gerenciar Receitas.` });
      setParsedRecipe(null);
      setRecipeImageUrl("");
      setResult("");
      setInput("");
    } catch (e: any) {
      toast({ title: "Erro ao salvar", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const updateRecipeField = (field: string, value: any) => {
    if (!parsedRecipe) return;
    setParsedRecipe({
      ...parsedRecipe,
      recipe: { ...parsedRecipe.recipe, [field]: value },
    });
  };

  const saveFoods = async () => {
    for (const food of parsedFoods) {
      await supabase.from("foods").insert({
        name: food.name,
        category: food.category || "outros",
        calories_per_100g: food.calories_per_100g || 0,
        protein_per_100g: food.protein_per_100g || 0,
        carbs_per_100g: food.carbs_per_100g || 0,
        fat_per_100g: food.fat_per_100g || 0,
        fiber_per_100g: food.fiber_per_100g || 0,
        processing_level: food.processing_level || "natural",
        glycemic_impact: food.glycemic_impact || "low",
        tags: food.tags || [],
      });
      await logAdminAction("create", "food", undefined, { name: food.name, via: "ai_assistant" });
    }
    toast({ title: `${parsedFoods.length} alimento(s) cadastrado(s)!` });
    setParsedFoods([]);
  };

  const modes = [
    { value: "food", label: "Cadastrar Alimentos" },
    { value: "recipe", label: "Cadastrar Receita" },
    { value: "description", label: "Gerar Descrição" },
    { value: "duplicate", label: "Detectar Duplicados" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">🤖 Assistente IA</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><Bot className="h-5 w-5 text-primary" /> Assistente Inteligente</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Select value={mode} onValueChange={setMode}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {modes.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
            </SelectContent>
          </Select>

          <Textarea
            placeholder={
              mode === "food"
                ? "Cole aqui os dados nutricionais. Ex:\nArroz branco cozido - 130 kcal, 2.7g proteína, 28g carboidratos, 0.3g gordura, 0.4g fibra por 100g"
                : mode === "recipe"
                  ? "Cole a receita aqui (pode ser desorganizada). A IA vai estruturar e cadastrar automaticamente!\nEx: Frango grelhado com batata doce, 400g de peito, 2 batatas médias..."
                  : mode === "description"
                    ? "Descreva o que precisa (receita, aula, desafio) e a IA sugere uma descrição..."
                    : "Cole nomes de alimentos para verificar possíveis duplicados..."
            }
            value={input}
            onChange={e => setInput(e.target.value)}
            rows={6}
          />

          {/* Recipe image upload - only show in recipe mode */}
          {mode === "recipe" && (
            <div>
              <Label className="text-sm">Foto da receita (opcional)</Label>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={uploadImage} />
              {recipeImageUrl ? (
                <div className="relative mt-1">
                  <img src={recipeImageUrl} alt="Preview" className="w-full h-32 object-cover rounded-lg" />
                  <Button size="icon" variant="destructive" className="absolute top-1 right-1 h-6 w-6" onClick={() => setRecipeImageUrl("")}>
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ) : (
                <Button variant="outline" className="w-full mt-1" onClick={() => fileRef.current?.click()} disabled={uploading}>
                  <ImagePlus className="h-4 w-4 mr-2" /> {uploading ? "Enviando..." : "Upload Foto"}
                </Button>
              )}
            </div>
          )}

          <Button onClick={processInput} disabled={loading || !input.trim()} className="w-full">
            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
            Processar
          </Button>
        </CardContent>
      </Card>

      {/* Parsed Recipe Preview */}
      {parsedRecipe && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Pencil className="h-4 w-4" /> Receita Identificada — Revise antes de salvar
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {recipeImageUrl && (
              <img src={recipeImageUrl} alt="Receita" className="w-full h-40 object-cover rounded-lg" />
            )}

            <div>
              <Label className="text-xs">Título</Label>
              <Input value={parsedRecipe.recipe.title} onChange={e => updateRecipeField("title", e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">Descrição</Label>
              <Textarea value={parsedRecipe.recipe.description} onChange={e => updateRecipeField("description", e.target.value)} rows={2} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Porções</Label><Input type="number" min={1} value={parsedRecipe.recipe.servings} onChange={e => updateRecipeField("servings", parseInt(e.target.value) || 1)} /></div>
              <div><Label className="text-xs">Preparo (min)</Label><Input type="number" min={0} value={parsedRecipe.recipe.prep_time_minutes} onChange={e => updateRecipeField("prep_time_minutes", parseInt(e.target.value) || 0)} /></div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Calorias/porção</Label><Input type="number" min={0} value={parsedRecipe.recipe.calories_per_serving} onChange={e => updateRecipeField("calories_per_serving", parseInt(e.target.value) || 0)} /></div>
              <div><Label className="text-xs">Proteína (g)</Label><Input type="number" min={0} step="0.1" value={parsedRecipe.recipe.protein_per_serving} onChange={e => updateRecipeField("protein_per_serving", parseFloat(e.target.value) || 0)} /></div>
              <div><Label className="text-xs">Carbos (g)</Label><Input type="number" min={0} step="0.1" value={parsedRecipe.recipe.carbs_per_serving} onChange={e => updateRecipeField("carbs_per_serving", parseFloat(e.target.value) || 0)} /></div>
              <div><Label className="text-xs">Gordura (g)</Label><Input type="number" min={0} step="0.1" value={parsedRecipe.recipe.fat_per_serving} onChange={e => updateRecipeField("fat_per_serving", parseFloat(e.target.value) || 0)} /></div>
            </div>

            {/* Ingredients preview */}
            {parsedRecipe.ingredients?.length > 0 && (
              <div>
                <Label className="text-xs font-medium">Ingredientes ({parsedRecipe.ingredients.length})</Label>
                <div className="space-y-1 mt-1">
                  {parsedRecipe.ingredients.map((ing, i) => (
                    <div key={i} className="text-sm bg-secondary rounded px-2 py-1">
                      {ing.quantity} {ing.unit} — {ing.name}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Steps preview */}
            {parsedRecipe.steps?.length > 0 && (
              <div>
                <Label className="text-xs font-medium">Modo de Preparo ({parsedRecipe.steps.length} passos)</Label>
                <div className="space-y-1 mt-1">
                  {parsedRecipe.steps.map((s, i) => (
                    <div key={i} className="text-sm bg-secondary rounded px-2 py-1 flex gap-2">
                      <span className="font-bold text-primary flex-shrink-0">{i + 1}.</span>
                      <span>{s.instruction}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <Switch checked={parsedRecipe.recipe.published || false} onCheckedChange={v => updateRecipeField("published", v)} />
              <Label className="text-xs">Publicar receita agora</Label>
            </div>

            <p className="text-xs text-muted-foreground">
              {parsedRecipe.recipe.published ? "A receita ficará visível para os usuários." : "A receita será salva como rascunho. Publique em Gerenciar Receitas."}
            </p>

            <Button onClick={saveRecipe} disabled={saving} className="w-full">
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              Cadastrar Receita
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Generic result display (non-recipe modes) */}
      {result && !parsedRecipe && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Resultado</CardTitle>
              <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(result)}>
                <Copy className="h-3.5 w-3.5 mr-1" /> Copiar
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <pre className="text-sm whitespace-pre-wrap bg-secondary p-4 rounded-lg">{result}</pre>
          </CardContent>
        </Card>
      )}

      {/* Parsed foods */}
      {parsedFoods.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Alimentos Identificados ({parsedFoods.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {parsedFoods.map((f, i) => (
              <div key={i} className="rounded-lg bg-secondary p-3">
                <p className="font-medium text-sm">{f.name}</p>
                <p className="text-xs text-muted-foreground">
                  {f.calories_per_100g} kcal · P{f.protein_per_100g}g · C{f.carbs_per_100g}g · G{f.fat_per_100g}g · F{f.fiber_per_100g}g /100g
                </p>
                <p className="text-xs text-muted-foreground">{f.category} · {f.processing_level} · IG: {f.glycemic_impact}</p>
                {f.tags?.length > 0 && (
                  <div className="flex gap-1 mt-1">
                    {f.tags.map(t => <span key={t} className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary">{t}</span>)}
                  </div>
                )}
              </div>
            ))}
            <Button onClick={saveFoods} className="w-full">
              <CheckCircle className="h-4 w-4 mr-2" /> Salvar {parsedFoods.length} Alimento(s)
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
