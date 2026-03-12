import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { logAdminAction } from "@/lib/adminLogger";
import { Plus, Edit, Trash2, Search } from "lucide-react";

interface Food {
  id: string;
  name: string;
  category: string;
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  fiber_per_100g: number;
  base_portion_g: number;
  processing_level: string;
  glycemic_impact: string;
  tags: string[];
}

const categories = [
  "bovino","suíno","frango","peixe","frutos_do_mar","aves","vísceras","caça",
  "raiz","tubérculo","folha","vegetal","fruta","grão","cereal","leguminosa",
  "laticínio","ovo","oleaginosa","semente","bebida","industrializado","tempero","outros"
];
const foodTypes = [
  "corte","órgão","extremidade","raiz","tubérculo","folha","talo","bulbo",
  "fruto","grão","farinha","leite","queijo","iogurte","bebida","semente",
  "castanha","tempero","processado"
];
const processingLevels = ["natural", "minimamente_processado", "processado", "ultraprocessado"];
const glycemicLevels = ["low", "medium", "high"];

export default function AdminFoods() {
  const [foods, setFoods] = useState<Food[]>([]);
  const [filtered, setFiltered] = useState<Food[]>([]);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [calFilter, setCalFilter] = useState("all");
  const [protFilter, setProtFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Food | null>(null);
  const [form, setForm] = useState({
    name: "", category: "outros", calories_per_100g: 0, protein_per_100g: 0,
    carbs_per_100g: 0, fat_per_100g: 0, fiber_per_100g: 0, base_portion_g: 100,
    processing_level: "natural", glycemic_impact: "low", tags: [] as string[],
  });
  const [tagsInput, setTagsInput] = useState("");
  const { toast } = useToast();

  useEffect(() => { load(); }, []);
  useEffect(() => {
    let r = foods;
    if (search) r = r.filter(f => f.name.toLowerCase().includes(search.toLowerCase()));
    if (catFilter !== "all") r = r.filter(f => f.category === catFilter);
    if (typeFilter !== "all") r = r.filter(f => (f.tags || []).includes(typeFilter));
    if (calFilter !== "all") {
      if (calFilter === "low") r = r.filter(f => f.calories_per_100g <= 50);
      else if (calFilter === "medium") r = r.filter(f => f.calories_per_100g > 50 && f.calories_per_100g <= 200);
      else if (calFilter === "high") r = r.filter(f => f.calories_per_100g > 200);
    }
    if (protFilter !== "all") {
      if (protFilter === "low") r = r.filter(f => f.protein_per_100g <= 5);
      else if (protFilter === "medium") r = r.filter(f => f.protein_per_100g > 5 && f.protein_per_100g <= 20);
      else if (protFilter === "high") r = r.filter(f => f.protein_per_100g > 20);
    }
    setFiltered(r);
  }, [foods, search, catFilter, typeFilter, calFilter, protFilter]);

  const load = async () => {
    const { data } = await supabase.from("foods").select("*").order("name");
    if (data) { setFoods(data as Food[]); setFiltered(data as Food[]); }
  };

  const save = async () => {
    const payload = { ...form, tags: tagsInput.split(",").map(t => t.trim()).filter(Boolean) };
    if (editing) {
      await supabase.from("foods").update(payload).eq("id", editing.id);
      await logAdminAction("update", "food", editing.id);
    } else {
      await supabase.from("foods").insert(payload);
      await logAdminAction("create", "food");
    }
    toast({ title: "Alimento salvo" });
    resetForm();
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Remover alimento?")) return;
    await supabase.from("foods").delete().eq("id", id);
    await logAdminAction("delete", "food", id);
    toast({ title: "Alimento removido" });
    load();
  };

  const openEdit = (f: Food) => {
    setEditing(f);
    setForm({
      name: f.name, category: f.category, calories_per_100g: f.calories_per_100g,
      protein_per_100g: f.protein_per_100g, carbs_per_100g: f.carbs_per_100g,
      fat_per_100g: f.fat_per_100g, fiber_per_100g: f.fiber_per_100g,
      base_portion_g: f.base_portion_g, processing_level: f.processing_level,
      glycemic_impact: f.glycemic_impact, tags: f.tags || [],
    });
    setTagsInput((f.tags || []).join(", "));
    setShowForm(true);
  };

  const resetForm = () => {
    setShowForm(false); setEditing(null); setTagsInput("");
    setForm({ name: "", category: "outros", calories_per_100g: 0, protein_per_100g: 0, carbs_per_100g: 0, fat_per_100g: 0, fiber_per_100g: 0, base_portion_g: 100, processing_level: "natural", glycemic_impact: "low", tags: [] });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">🍎 Gestão de Alimentos</h1>
        <Button onClick={() => { resetForm(); setShowForm(true); }}>
          <Plus className="h-4 w-4 mr-1" /> Novo Alimento
        </Button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar por nome..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={catFilter} onValueChange={setCatFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Categoria" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas categorias</SelectItem>
            {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Tipo" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos tipos</SelectItem>
            {foodTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={calFilter} onValueChange={setCalFilter}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Calorias" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas calorias</SelectItem>
            <SelectItem value="low">≤ 50 kcal</SelectItem>
            <SelectItem value="medium">51–200 kcal</SelectItem>
            <SelectItem value="high">&gt; 200 kcal</SelectItem>
          </SelectContent>
        </Select>
        <Select value={protFilter} onValueChange={setProtFilter}>
          <SelectTrigger className="w-[150px]"><SelectValue placeholder="Proteína" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toda proteína</SelectItem>
            <SelectItem value="low">≤ 5g</SelectItem>
            <SelectItem value="medium">6–20g</SelectItem>
            <SelectItem value="high">&gt; 20g</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <p className="text-sm text-muted-foreground">{filtered.length} alimento(s)</p>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Editar" : "Novo"} Alimento</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Nome</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>Categoria</Label>
              <Select value={form.category} onValueChange={v => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Calorias/100g</Label><Input type="number" value={form.calories_per_100g} onChange={e => setForm({ ...form, calories_per_100g: Number(e.target.value) })} /></div>
              <div><Label>Proteínas/100g</Label><Input type="number" value={form.protein_per_100g} onChange={e => setForm({ ...form, protein_per_100g: Number(e.target.value) })} /></div>
              <div><Label>Carboidratos/100g</Label><Input type="number" value={form.carbs_per_100g} onChange={e => setForm({ ...form, carbs_per_100g: Number(e.target.value) })} /></div>
              <div><Label>Gorduras/100g</Label><Input type="number" value={form.fat_per_100g} onChange={e => setForm({ ...form, fat_per_100g: Number(e.target.value) })} /></div>
              <div><Label>Fibras/100g</Label><Input type="number" value={form.fiber_per_100g} onChange={e => setForm({ ...form, fiber_per_100g: Number(e.target.value) })} /></div>
              <div><Label>Porção base (g)</Label><Input type="number" value={form.base_portion_g} onChange={e => setForm({ ...form, base_portion_g: Number(e.target.value) })} /></div>
            </div>
            <div><Label>Processamento</Label>
              <Select value={form.processing_level} onValueChange={v => setForm({ ...form, processing_level: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{processingLevels.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Impacto Glicêmico</Label>
              <Select value={form.glycemic_impact} onValueChange={v => setForm({ ...form, glycemic_impact: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{glycemicLevels.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Tags (separadas por vírgula)</Label><Input value={tagsInput} onChange={e => setTagsInput(e.target.value)} placeholder="integral, fibra, vegano" /></div>
            <Button onClick={save} className="w-full">Salvar</Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="space-y-2">
        {filtered.map((f) => (
          <Card key={f.id}>
            <CardContent className="flex items-center justify-between p-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-medium text-sm">{f.name}</p>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">{f.category}</span>
                  {(f.tags || []).map(t => (
                    <span key={t} className="text-xs px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">{t}</span>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  {f.calories_per_100g} kcal · P{f.protein_per_100g}g · C{f.carbs_per_100g}g · G{f.fat_per_100g}g · F{f.fiber_per_100g}g /100g
                </p>
              </div>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(f)}><Edit className="h-3.5 w-3.5" /></Button>
                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => remove(f.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">Nenhum alimento cadastrado</p>}
      </div>
    </div>
  );
}
