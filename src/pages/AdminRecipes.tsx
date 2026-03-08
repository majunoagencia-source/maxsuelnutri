import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2, ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";

interface Recipe {
  id: string; title: string; description: string | null; image_url: string | null;
  video_url: string | null; servings: number; prep_time_minutes: number;
  calories_per_serving: number | null; protein_per_serving: number | null;
  carbs_per_serving: number | null; fat_per_serving: number | null;
  published: boolean;
}
interface Ingredient { id?: string; name: string; quantity: number; unit: string; position: number }
interface Step { id?: string; step_number: number; instruction: string }

const emptyRecipe = {
  title: "", description: "", image_url: "", video_url: "", servings: 1,
  prep_time_minutes: 30, calories_per_serving: 0, protein_per_serving: 0,
  carbs_per_serving: 0, fat_per_serving: 0, published: false, category: "geral",
};

const categoryOptions = [
  { value: "cafe", label: "☕ Café da Manhã" },
  { value: "almoco", label: "🍛 Almoço" },
  { value: "jantar", label: "🌙 Jantar" },
  { value: "lanche", label: "🥪 Lanche" },
  { value: "sobremesa", label: "🍰 Sobremesa" },
  { value: "geral", label: "🍽️ Geral" },
];

export default function AdminRecipes() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyRecipe);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [steps, setSteps] = useState<Step[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    const { data } = await supabase.from("recipes").select("*").order("created_at", { ascending: false });
    if (data) setRecipes(data as Recipe[]);
  };

  useEffect(() => { load(); }, []);

  const openNew = () => {
    setEditId(null); setForm(emptyRecipe); setIngredients([]); setSteps([]); setOpen(true);
  };

  const openEdit = async (r: Recipe) => {
    setEditId(r.id);
    setForm({
      title: r.title, description: r.description || "", image_url: r.image_url || "",
      video_url: r.video_url || "", servings: r.servings, prep_time_minutes: r.prep_time_minutes,
      calories_per_serving: r.calories_per_serving || 0, protein_per_serving: r.protein_per_serving || 0,
      carbs_per_serving: r.carbs_per_serving || 0, fat_per_serving: r.fat_per_serving || 0, published: r.published,
      category: (r as any).category || "geral",
    });
    const [iRes, sRes] = await Promise.all([
      supabase.from("recipe_ingredients").select("*").eq("recipe_id", r.id).order("position"),
      supabase.from("recipe_steps").select("*").eq("recipe_id", r.id).order("step_number"),
    ]);
    setIngredients((iRes.data || []) as Ingredient[]);
    setSteps((sRes.data || []) as Step[]);
    setOpen(true);
  };

  const uploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    setUploading(true);
    const file = e.target.files[0];
    const path = `${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from("recipe-images").upload(path, file);
    if (error) { toast.error("Erro no upload"); setUploading(false); return; }
    const { data } = supabase.storage.from("recipe-images").getPublicUrl(path);
    setForm(f => ({ ...f, image_url: data.publicUrl }));
    setUploading(false);
  };

  const save = async () => {
    if (!form.title.trim()) { toast.error("Título é obrigatório"); return; }

    let recipeId = editId;

    if (editId) {
      const { error } = await supabase.from("recipes").update(form).eq("id", editId);
      if (error) { toast.error(error.message); return; }
    } else {
      const { data, error } = await supabase.from("recipes").insert(form).select("id").single();
      if (error) { toast.error(error.message); return; }
      recipeId = data.id;
    }

    // Save ingredients: delete old, insert new
    await supabase.from("recipe_ingredients").delete().eq("recipe_id", recipeId!);
    if (ingredients.length > 0) {
      await supabase.from("recipe_ingredients").insert(
        ingredients.map((ing, i) => ({ recipe_id: recipeId!, name: ing.name, quantity: ing.quantity, unit: ing.unit, position: i }))
      );
    }

    // Save steps
    await supabase.from("recipe_steps").delete().eq("recipe_id", recipeId!);
    if (steps.length > 0) {
      await supabase.from("recipe_steps").insert(
        steps.map((s, i) => ({ recipe_id: recipeId!, step_number: i + 1, instruction: s.instruction }))
      );
    }

    toast.success(editId ? "Receita atualizada!" : "Receita criada!");
    setOpen(false);
    load();
  };

  const deleteRecipe = async (id: string) => {
    if (!confirm("Excluir esta receita?")) return;
    await supabase.from("recipes").delete().eq("id", id);
    toast.success("Receita excluída");
    load();
  };

  const addIngredient = () => setIngredients(prev => [...prev, { name: "", quantity: 0, unit: "g", position: prev.length }]);
  const removeIngredient = (i: number) => setIngredients(prev => prev.filter((_, idx) => idx !== i));
  const updateIngredient = (i: number, field: string, val: any) =>
    setIngredients(prev => prev.map((ing, idx) => idx === i ? { ...ing, [field]: val } : ing));

  const addStep = () => setSteps(prev => [...prev, { step_number: prev.length + 1, instruction: "" }]);
  const removeStep = (i: number) => setSteps(prev => prev.filter((_, idx) => idx !== i));
  const updateStep = (i: number, val: string) =>
    setSteps(prev => prev.map((s, idx) => idx === i ? { ...s, instruction: val } : s));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">🍽️ Gerenciar Receitas</h1>
        <Button onClick={openNew} size="sm"><Plus className="h-4 w-4 mr-1" /> Nova</Button>
      </div>

      <div className="space-y-3">
        {recipes.map(r => (
          <Card key={r.id}>
            <CardContent className="flex items-center gap-3 p-4">
              {r.image_url && <img src={r.image_url} alt="" className="w-14 h-14 rounded-lg object-cover flex-shrink-0" />}
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{r.title}</p>
                <p className="text-xs text-muted-foreground">{r.servings} porções · {r.prep_time_minutes}min · {r.published ? "✅ Publicada" : "⏳ Rascunho"}</p>
              </div>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => deleteRecipe(r.id)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {recipes.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhuma receita cadastrada.</p>}
      </div>

      {/* Recipe form dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId ? "Editar Receita" : "Nova Receita"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Título *</Label>
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div>
              <Label>Descrição</Label>
              <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
            </div>

            {/* Image */}
            <div>
              <Label>Imagem</Label>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={uploadImage} />
              {form.image_url ? (
                <div className="relative mt-1">
                  <img src={form.image_url} alt="" className="w-full h-32 object-cover rounded-lg" />
                  <Button size="icon" variant="destructive" className="absolute top-1 right-1 h-6 w-6" onClick={() => setForm(f => ({ ...f, image_url: "" }))}>
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ) : (
                <Button variant="outline" className="w-full mt-1" onClick={() => fileRef.current?.click()} disabled={uploading}>
                  <ImagePlus className="h-4 w-4 mr-2" /> {uploading ? "Enviando..." : "Upload Imagem"}
                </Button>
              )}
            </div>

            <div>
              <Label>Categoria</Label>
              <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {categoryOptions.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>URL do Vídeo</Label>
              <Input placeholder="https://youtube.com/watch?v=..." value={form.video_url} onChange={e => setForm(f => ({ ...f, video_url: e.target.value }))} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div><Label>Porções</Label><Input type="number" min={1} value={form.servings} onChange={e => setForm(f => ({ ...f, servings: parseInt(e.target.value) || 1 }))} /></div>
              <div><Label>Preparo (min)</Label><Input type="number" min={0} value={form.prep_time_minutes} onChange={e => setForm(f => ({ ...f, prep_time_minutes: parseInt(e.target.value) || 0 }))} /></div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div><Label>Calorias/porção</Label><Input type="number" min={0} value={form.calories_per_serving} onChange={e => setForm(f => ({ ...f, calories_per_serving: parseInt(e.target.value) || 0 }))} /></div>
              <div><Label>Proteína (g)</Label><Input type="number" min={0} step="0.1" value={form.protein_per_serving} onChange={e => setForm(f => ({ ...f, protein_per_serving: parseFloat(e.target.value) || 0 }))} /></div>
              <div><Label>Carbos (g)</Label><Input type="number" min={0} step="0.1" value={form.carbs_per_serving} onChange={e => setForm(f => ({ ...f, carbs_per_serving: parseFloat(e.target.value) || 0 }))} /></div>
              <div><Label>Gordura (g)</Label><Input type="number" min={0} step="0.1" value={form.fat_per_serving} onChange={e => setForm(f => ({ ...f, fat_per_serving: parseFloat(e.target.value) || 0 }))} /></div>
            </div>

            {/* Ingredients */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Ingredientes</Label>
                <Button size="sm" variant="outline" onClick={addIngredient}><Plus className="h-3 w-3 mr-1" /> Adicionar</Button>
              </div>
              <div className="space-y-2">
                {ingredients.map((ing, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <Input className="w-16" type="number" step="0.1" placeholder="Qtd" value={ing.quantity || ""} onChange={e => updateIngredient(i, "quantity", parseFloat(e.target.value) || 0)} />
                    <Input className="w-16" placeholder="un" value={ing.unit} onChange={e => updateIngredient(i, "unit", e.target.value)} />
                    <Input className="flex-1" placeholder="Ingrediente" value={ing.name} onChange={e => updateIngredient(i, "name", e.target.value)} />
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => removeIngredient(i)}><X className="h-3 w-3" /></Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Steps */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Modo de Preparo</Label>
                <Button size="sm" variant="outline" onClick={addStep}><Plus className="h-3 w-3 mr-1" /> Passo</Button>
              </div>
              <div className="space-y-2">
                {steps.map((s, i) => (
                  <div key={i} className="flex gap-2 items-start">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold mt-2">{i + 1}</span>
                    <Textarea className="flex-1" rows={2} placeholder="Instrução..." value={s.instruction} onChange={e => updateStep(i, e.target.value)} />
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive mt-2" onClick={() => removeStep(i)}><X className="h-3 w-3" /></Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Switch checked={form.published} onCheckedChange={v => setForm(f => ({ ...f, published: v }))} />
              <Label>Publicar receita</Label>
            </div>

            <Button onClick={save} className="w-full">Salvar Receita</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
