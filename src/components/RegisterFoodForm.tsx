import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Camera, Check, Loader2, Package, Apple } from "lucide-react";
import { compressImage } from "@/lib/imageCompression";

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
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [fiber, setFiber] = useState("");
  const [portionDesc, setPortionDesc] = useState("100g");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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

  const canSave = name.trim().length > 0 && calories;

  const handleSave = async () => {
    if (!user || !canSave) return;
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
        name: name.trim(),
        food_type: foodType,
        calories_per_100g: parseFloat(calories) || 0,
        protein_per_100g: parseFloat(protein) || 0,
        carbs_per_100g: parseFloat(carbs) || 0,
        fat_per_100g: parseFloat(fat) || 0,
        fiber_per_100g: parseFloat(fiber) || 0,
        portion_description: portionDesc,
        label_photo_url: labelPhotoUrl,
        source: foodType === "industrialized" ? "label" : "manual",
        confidence_score: foodType === "industrialized" ? 3 : 2,
        status: "private",
      });

      if (error) throw error;

      toast({ title: "✅ Alimento cadastrado!", description: `${name} salvo como privado. Você pode enviar para aprovação.` });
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
          <Input placeholder="Nome do alimento" value={name} onChange={e => setName(e.target.value)} />

          <div>
            <p className="text-xs text-muted-foreground mb-1.5">Tipo</p>
            <Select value={foodType} onValueChange={v => setFoodType(v as any)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ingredient">
                  <span className="flex items-center gap-1.5"><Apple className="h-3.5 w-3.5" /> Alimento simples/natural</span>
                </SelectItem>
                <SelectItem value="industrialized">
                  <span className="flex items-center gap-1.5"><Package className="h-3.5 w-3.5" /> Industrializado (com rótulo)</span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <p className="text-xs text-muted-foreground mb-1.5">Valores nutricionais (por 100g)</p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-muted-foreground">Calorias (kcal)*</label>
                <Input type="number" value={calories} onChange={e => setCalories(e.target.value)} className="h-8 text-sm" />
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground">Proteína (g)</label>
                <Input type="number" value={protein} onChange={e => setProtein(e.target.value)} className="h-8 text-sm" />
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground">Carboidratos (g)</label>
                <Input type="number" value={carbs} onChange={e => setCarbs(e.target.value)} className="h-8 text-sm" />
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground">Gordura (g)</label>
                <Input type="number" value={fat} onChange={e => setFat(e.target.value)} className="h-8 text-sm" />
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground">Fibra (g)</label>
                <Input type="number" value={fiber} onChange={e => setFiber(e.target.value)} className="h-8 text-sm" />
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground">Porção padrão</label>
                <Input value={portionDesc} onChange={e => setPortionDesc(e.target.value)} className="h-8 text-sm" />
              </div>
            </div>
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
            * O alimento será salvo como <strong>privado</strong> (só você vê). Depois pode enviar para aprovação do nutricionista.
          </p>

          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={onClose}>Cancelar</Button>
            <Button className="flex-1 gap-1" disabled={!canSave || saving} onClick={handleSave}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Salvar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
