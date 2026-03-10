import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Camera, Shield, Settings, LogOut } from "lucide-react";
import { calculateBMI, getBMICategory, calculateBMR, calculateTDEE, calculateCalorieGoal, goalLabels, activityLabels } from "@/lib/calculations";
import { Link, useNavigate } from "react-router-dom";

export default function Profile() {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    name: "",
    age: "",
    sex: "other",
    height_cm: "",
    current_weight: "",
    goal_weight: "",
    activity_level: "moderate",
    main_goal: "lose_weight",
  });

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("name, age, sex, height_cm, current_weight, goal_weight, activity_level, main_goal, avatar_url")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        if (data) {
          setForm({
            name: data.name || "",
            age: data.age?.toString() || "",
            sex: data.sex || "other",
            height_cm: data.height_cm?.toString() || "",
            current_weight: data.current_weight?.toString() || "",
            goal_weight: data.goal_weight?.toString() || "",
            activity_level: data.activity_level || "moderate",
            main_goal: data.main_goal || "lose_weight",
          });
          setAvatarUrl(data.avatar_url);
        }
      });
  }, [user]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingAvatar(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `${user.id}/avatar.${ext}`;
      // Remove old avatar if exists
      await supabase.storage.from("avatars").remove([path]);
      const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      const url = `${data.publicUrl}?t=${Date.now()}`;
      await supabase.from("profiles").update({ avatar_url: url }).eq("id", user.id);
      setAvatarUrl(url);
      toast({ title: "Foto atualizada! ✅" });
    } catch (err: any) {
      toast({ title: "Erro ao enviar foto", description: err.message, variant: "destructive" });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    // Validate height is in cm
    const heightVal = form.height_cm ? parseInt(form.height_cm) : null;
    if (heightVal !== null && (heightVal < 50 || heightVal > 250)) {
      toast({ title: "Altura inválida", description: "Informe a altura em centímetros (ex: 173)", variant: "destructive" });
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        name: form.name,
        age: form.age ? parseInt(form.age) : null,
        sex: form.sex,
        height_cm: heightVal,
        current_weight: form.current_weight ? parseFloat(form.current_weight) : null,
        goal_weight: form.goal_weight ? parseFloat(form.goal_weight) : null,
        activity_level: form.activity_level,
        main_goal: form.main_goal,
      })
      .eq("id", user.id);

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Perfil atualizado! ✅" });
    }
    setSaving(false);
  };

  // Calculations
  const w = parseFloat(form.current_weight) || 0;
  const h = parseFloat(form.height_cm) || 0;
  const age = parseInt(form.age) || 0;
  const bmi = w && h ? calculateBMI(w, h) : 0;
  const bmr = w && h && age ? calculateBMR(w, h, age, form.sex) : 0;
  const tdee = bmr ? calculateTDEE(bmr, form.activity_level) : 0;
  const calorieGoal = tdee ? calculateCalorieGoal(tdee, form.main_goal) : 0;

  const initials = form.name ? form.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() : "👤";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">👤 Meu Perfil</h1>

      {/* Avatar section */}
      <div className="flex flex-col items-center gap-3">
        <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
          <Avatar className="h-24 w-24 border-4 border-primary/20">
            {avatarUrl ? (
              <AvatarImage src={avatarUrl} alt={form.name} />
            ) : null}
            <AvatarFallback className="text-2xl bg-primary/10 text-primary">{initials}</AvatarFallback>
          </Avatar>
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
            <Camera className="h-6 w-6 text-white" />
          </div>
          {uploadingAvatar && (
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50">
              <div className="h-6 w-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
        <Button variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploadingAvatar}>
          {uploadingAvatar ? "Enviando..." : "📷 Alterar foto"}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dados Pessoais</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium">Nome</label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Idade</label>
              <Input type="number" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium">Sexo</label>
              <Select value={form.sex} onValueChange={(v) => setForm({ ...form, sex: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Masculino</SelectItem>
                  <SelectItem value="female">Feminino</SelectItem>
                  <SelectItem value="other">Outro</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium">Altura (cm)</label>
              <Input
                type="number"
                min="100"
                max="250"
                step="1"
                placeholder="Ex: 173"
                value={form.height_cm}
                onChange={(e) => {
                  const val = e.target.value.replace(/[.,]/g, "");
                  if (val === "" || (Number(val) >= 0 && Number(val) <= 250)) {
                    setForm({ ...form, height_cm: val });
                  }
                }}
              />
              {form.height_cm && Number(form.height_cm) > 0 && Number(form.height_cm) < 100 && (
                <p className="text-xs text-destructive mt-1">Use centímetros (ex: 173), não metros</p>
              )}
            </div>
            <div>
              <label className="text-sm font-medium">Peso Atual (kg)</label>
              <Input type="number" step="0.1" value={form.current_weight} onChange={(e) => setForm({ ...form, current_weight: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium">Peso Meta (kg)</label>
              <Input type="number" step="0.1" value={form.goal_weight} onChange={(e) => setForm({ ...form, goal_weight: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Nível de Atividade</label>
              <Select value={form.activity_level} onValueChange={(v) => setForm({ ...form, activity_level: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(activityLabels).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Objetivo</label>
              <Select value={form.main_goal} onValueChange={(v) => setForm({ ...form, main_goal: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(goalLabels).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={handleSave} disabled={saving} className="w-full">
            {saving ? "Salvando..." : "💾 Salvar Perfil"}
          </Button>
        </CardContent>
      </Card>

      {/* Calculated metrics */}
      {bmi > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">📊 Seus Indicadores</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-secondary p-4 text-center">
                <p className="text-2xl font-bold text-primary">{bmi}</p>
                <p className="text-xs text-muted-foreground">IMC — {getBMICategory(bmi)}</p>
              </div>
              <div className="rounded-lg bg-secondary p-4 text-center">
                <p className="text-2xl font-bold text-primary">{bmr}</p>
                <p className="text-xs text-muted-foreground">Taxa Metabólica Basal (kcal)</p>
              </div>
              <div className="rounded-lg bg-secondary p-4 text-center">
                <p className="text-2xl font-bold text-primary">{tdee}</p>
                <p className="text-xs text-muted-foreground">Gasto Energético Diário (kcal)</p>
              </div>
              <div className="rounded-lg bg-secondary p-4 text-center">
                <p className="text-2xl font-bold text-wellness-orange">{calorieGoal}</p>
                <p className="text-xs text-muted-foreground">Meta Calórica Sugerida (kcal)</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick links - visible on mobile */}
      {/* Quick links */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">⚡ Ações Rápidas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {isAdmin && (
            <Button asChild variant="outline" className="w-full justify-start gap-2">
              <Link to="/admin">
                <Shield className="h-4 w-4" />
                Painel Administrativo
              </Link>
            </Button>
          )}
          <Button asChild variant="outline" className="w-full justify-start gap-2">
            <Link to="/settings">
              <Settings className="h-4 w-4" />
              Configurações
            </Link>
          </Button>
          <Button
            variant="destructive"
            className="w-full justify-start gap-2"
            onClick={async () => { await signOut(); navigate("/auth"); }}
          >
            <LogOut className="h-4 w-4" />
            Sair da conta
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
