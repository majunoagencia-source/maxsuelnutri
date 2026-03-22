import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Camera, Check, Loader2, Package, Apple, Sparkles, Search } from "lucide-react";
import { compressImage } from "@/lib/imageCompression";

interface AIResult {
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  fiber_per_100g: number;
  category: string;
  processing_level: string;
  glycemic_impact: string;
  canonical_name: string;
}

interface RegisterFoodFormProps {
  onClose: () => void;
  onSaved?: () => void;
  initialName?: string;
}

export function RegisterFoodForm({ onClose, onSaved, initialName = "" }: RegisterFoodFormProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const photoRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(initialName);
  const [foodType, setFoodType] = useState<"ingredient" | "industrialized">("ingredient");
  const [portionDesc, setPortionDesc] = useState("100g");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<AIResult | null>(null);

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

  const analyzeFood = async () => {
    if (!name.trim()) return;
    setAnalyzing(true);
    setAiResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("analyze-food", {
        body: { food_name: name.trim() },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setAiResult(data as AIResult);
    } catch (e: any) {
      toast({ title: "Erro na análise", description: e.message || "Tente novamente", variant: "destructive" });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSave = async () => {
    if (!user || !aiResult) return;
    setSaving(true);

    try {
      let labelPhotoUrl: string | null = null;
      if (photoFile) {
        const ext = photoFile.name.split(".").pop() || "webp";
        const path = `${user.id}/label-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("meal-photos").upload(path, photoFile);
        if (!upErr) {
          const { data: urlData } = supabase.storage.from("meal-photos").getPublicUrl(path);
          labelPhotoUrl = urlData.publicUrl;
        }
      }

      const { error } = await supabase.from("user_foods").insert({
        user_id: user.id,
        name: aiResult.canonical_name,
        food_type: foodType,
        calories_per_100g: aiResult.calories_per_100g,
        protein_per_100g: aiResult.protein_per_100g,
        carbs_per_100g: aiResult.carbs_per_100g,
        fat_per_100g: aiResult.fat_per_100g,
        fiber_per_100g: aiResult.fiber_per_100g,
        category: aiResult.category,
        portion_description: portionDesc,
        label_photo_url: labelPhotoUrl,
        source: foodType === "industrialized" ? "label" : "ai",
        confidence_score: 3,
        status: "private",
      });

      if (error) throw error;

      toast({ title: "✅ Alimento cadastrado!", description: `${aiResult.canonical_name} salvo com sucesso.` });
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
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" /> Cadastrar Alimento
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Step 1: Name + Analyze */}
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">Digite o nome do alimento e a IA preencherá os dados nutricionais automaticamente</p>
            <div className="flex gap-2">
              <Input
                placeholder="Ex: pão de queijo, granola, whey protein..."
                value={name}
                onChange={e => setName(e.target.value)}
                className="flex-1"
                onKeyDown={e => e.key === "Enter" && analyzeFood()}
              />
              <Button onClick={analyzeFood} disabled={!name.trim() || analyzing} size="icon" variant="default">
                {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          {analyzing && (
            <div className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground">
              <Sparkles className="h-4 w-4 animate-pulse text-primary" />
              Analisando com IA...
            </div>
          )}

          {/* Step 2: AI Result */}
          {aiResult && (
            <div className="space-y-4 animate-in fade-in-50">
              <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
                <p className="text-sm font-semibold">{aiResult.canonical_name}</p>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="secondary">🔥 {aiResult.calories_per_100g} kcal</Badge>
                  <Badge variant="secondary">P: {aiResult.protein_per_100g}g</Badge>
                  <Badge variant="secondary">C: {aiResult.carbs_per_100g}g</Badge>
                  <Badge variant="secondary">G: {aiResult.fat_per_100g}g</Badge>
                  <Badge variant="secondary">F: {aiResult.fiber_per_100g}g</Badge>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline" className="text-[10px]">{aiResult.category}</Badge>
                  <Badge variant="outline" className="text-[10px]">{aiResult.processing_level}</Badge>
                  <Badge variant="outline" className="text-[10px]">IG: {aiResult.glycemic_impact}</Badge>
                </div>
                <p className="text-[10px] text-muted-foreground">* Valores por 100g estimados pela IA (base TACO)</p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground mb-1.5">Tipo</p>
                <Select value={foodType} onValueChange={v => setFoodType(v as any)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ingredient">
                      <span className="flex items-center gap-1.5"><Apple className="h-3.5 w-3.5" /> Natural / simples</span>
                    </SelectItem>
                    <SelectItem value="industrialized">
                      <span className="flex items-center gap-1.5"><Package className="h-3.5 w-3.5" /> Industrializado</span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {foodType === "industrialized" && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1.5">📸 Foto do rótulo (opcional)</p>
                  {photoPreview ? (
                    <div className="relative">
                      <img src={photoPreview} alt="Rótulo" className="w-full max-h-40 object-contain rounded-lg bg-muted/20" />
                      <Button size="sm" variant="destructive" className="absolute top-1 right-1 h-6 text-[10px]"
                        onClick={() => { setPhotoFile(null); setPhotoPreview(null); }}>
                        Remover
                      </Button>
                    </div>
                  ) : (
                    <Button variant="outline" size="sm" className="w-full gap-1.5 text-xs"
                      onClick={() => photoRef.current?.click()}>
                      <Camera className="h-3.5 w-3.5" /> Tirar foto ou escolher da galeria
                    </Button>
                  )}
                  <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoSelect} />
                </div>
              )}

              <p className="text-[10px] text-muted-foreground">
                O alimento será salvo como <strong>privado</strong> (só você vê). Depois pode enviar para aprovação.
              </p>

              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={onClose}>Cancelar</Button>
                <Button className="flex-1 gap-1" disabled={saving} onClick={handleSave}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  Salvar
                </Button>
              </div>
            </div>
          )}

          {!aiResult && !analyzing && (
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={onClose}>Cancelar</Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
