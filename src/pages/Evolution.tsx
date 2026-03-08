import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Scale, Ruler, Camera, TrendingDown, Plus, Trash2, Target } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { toast } from "sonner";

interface WeightEntry { log_date: string; weight: number }
interface Measurement {
  id: string; measurement_date: string;
  waist_cm: number | null; hip_cm: number | null; chest_cm: number | null;
  arm_cm: number | null; thigh_cm: number | null;
}
interface ProgressPhoto {
  id: string; photo_url: string; photo_date: string;
  photo_type: string; weight_at_time: number | null; notes: string | null;
}

export default function Evolution() {
  const { user } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);

  // Weight data
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [goalWeight, setGoalWeight] = useState<number | null>(null);
  const [newWeight, setNewWeight] = useState("");
  const [weightPeriod, setWeightPeriod] = useState<"week" | "month" | "all">("month");

  // Measurements
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [newMeasure, setNewMeasure] = useState({ waist: "", hip: "", chest: "", arm: "", thigh: "" });

  // Photos
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [photoType, setPhotoType] = useState<"initial" | "progress">("progress");

  const fetchAll = async () => {
    if (!user) return;
    const today = new Date().toISOString().split("T")[0];

    const [wRes, pRes, mRes, phRes] = await Promise.all([
      supabase.from("daily_logs").select("log_date, weight").eq("user_id", user.id).not("weight", "is", null).order("log_date", { ascending: true }),
      supabase.from("profiles").select("goal_weight").eq("id", user.id).single(),
      supabase.from("body_measurements").select("*").eq("user_id", user.id).order("measurement_date", { ascending: false }).limit(60),
      supabase.from("progress_photos").select("*").eq("user_id", user.id).order("photo_date", { ascending: false }),
    ]);

    if (wRes.data) setWeights(wRes.data.filter(d => d.weight != null) as WeightEntry[]);
    if (pRes.data) setGoalWeight(pRes.data.goal_weight as number | null);
    if (mRes.data) setMeasurements(mRes.data as Measurement[]);
    if (phRes.data) setPhotos(phRes.data as ProgressPhoto[]);
  };

  useEffect(() => { fetchAll(); }, [user]);

  // Weight registration
  const saveWeight = async () => {
    if (!user || !newWeight) return;
    const today = new Date().toISOString().split("T")[0];
    const w = parseFloat(newWeight);
    if (isNaN(w) || w <= 0) return;

    const { error } = await supabase.from("daily_logs").upsert(
      { user_id: user.id, log_date: today, weight: w },
      { onConflict: "user_id,log_date" }
    );
    if (error) { toast.error("Erro ao salvar peso"); return; }

    // Update profile current weight too
    await supabase.from("profiles").update({ current_weight: w }).eq("id", user.id);
    toast.success("Peso registrado!");
    setNewWeight("");
    fetchAll();
  };

  // Filtered weight data
  const filteredWeights = (() => {
    const now = new Date();
    if (weightPeriod === "week") {
      const d = new Date(now); d.setDate(d.getDate() - 7);
      return weights.filter(w => new Date(w.log_date) >= d);
    }
    if (weightPeriod === "month") {
      const d = new Date(now); d.setMonth(d.getMonth() - 1);
      return weights.filter(w => new Date(w.log_date) >= d);
    }
    return weights;
  })();

  const chartData = filteredWeights.map(w => ({
    date: new Date(w.log_date + "T00:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
    peso: w.weight,
  }));

  // Save measurement
  const saveMeasurement = async () => {
    if (!user) return;
    const today = new Date().toISOString().split("T")[0];
    const data: any = { user_id: user.id, measurement_date: today };
    if (newMeasure.waist) data.waist_cm = parseFloat(newMeasure.waist);
    if (newMeasure.hip) data.hip_cm = parseFloat(newMeasure.hip);
    if (newMeasure.chest) data.chest_cm = parseFloat(newMeasure.chest);
    if (newMeasure.arm) data.arm_cm = parseFloat(newMeasure.arm);
    if (newMeasure.thigh) data.thigh_cm = parseFloat(newMeasure.thigh);

    if (Object.keys(data).length <= 2) { toast.error("Preencha ao menos uma medida"); return; }

    const { error } = await supabase.from("body_measurements").upsert(data, { onConflict: "user_id,measurement_date" });
    if (error) { toast.error("Erro ao salvar medidas"); return; }
    toast.success("Medidas registradas!");
    setNewMeasure({ waist: "", hip: "", chest: "", arm: "", thigh: "" });
    fetchAll();
  };

  // Upload photo
  const uploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user || !e.target.files?.[0]) return;
    setUploading(true);
    const file = e.target.files[0];
    const ext = file.name.split(".").pop();
    const path = `${user.id}/${Date.now()}.${ext}`;

    const { error: upErr } = await supabase.storage.from("progress-photos").upload(path, file);
    if (upErr) { toast.error("Erro no upload"); setUploading(false); return; }

    const { data: urlData } = supabase.storage.from("progress-photos").getPublicUrl(path);
    const latestWeight = weights.length ? weights[weights.length - 1].weight : null;

    await supabase.from("progress_photos").insert({
      user_id: user.id,
      photo_url: urlData.publicUrl,
      photo_date: new Date().toISOString().split("T")[0],
      photo_type: photoType,
      weight_at_time: latestWeight,
    });

    toast.success("Foto adicionada!");
    setUploading(false);
    fetchAll();
  };

  const deletePhoto = async (id: string) => {
    await supabase.from("progress_photos").delete().eq("id", id);
    toast.success("Foto removida");
    fetchAll();
  };

  // Measurement chart data
  const measureChartData = [...measurements].reverse().map(m => ({
    date: new Date(m.measurement_date + "T00:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
    cintura: m.waist_cm, quadril: m.hip_cm, peito: m.chest_cm, braço: m.arm_cm, coxa: m.thigh_cm,
  }));

  const weightDelta = weights.length >= 2 ? weights[weights.length - 1].weight - weights[0].weight : null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">📈 Evolução Corporal</h1>

      <Tabs defaultValue="weight" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="weight" className="gap-1"><Scale className="h-4 w-4" /> Peso</TabsTrigger>
          <TabsTrigger value="measures" className="gap-1"><Ruler className="h-4 w-4" /> Medidas</TabsTrigger>
          <TabsTrigger value="photos" className="gap-1"><Camera className="h-4 w-4" /> Fotos</TabsTrigger>
        </TabsList>

        {/* WEIGHT TAB */}
        <TabsContent value="weight" className="space-y-4 mt-4">
          {/* Register weight */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Registrar Peso</CardTitle>
            </CardHeader>
            <CardContent className="flex gap-2">
              <Input type="number" placeholder="Ex: 75.5" value={newWeight} onChange={e => setNewWeight(e.target.value)} className="flex-1" step="0.1" />
              <Button onClick={saveWeight} size="sm"><Plus className="h-4 w-4 mr-1" /> Salvar</Button>
            </CardContent>
          </Card>

          {/* Summary cards */}
          <div className="grid grid-cols-3 gap-3">
            <Card>
              <CardContent className="flex flex-col items-center p-4">
                <Scale className="h-6 w-6 text-primary mb-1" />
                <span className="text-lg font-bold">{weights.length ? `${weights[weights.length - 1].weight}kg` : "—"}</span>
                <span className="text-[10px] text-muted-foreground">Peso atual</span>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex flex-col items-center p-4">
                <Target className="h-6 w-6 text-accent mb-1" />
                <span className="text-lg font-bold">{goalWeight ? `${goalWeight}kg` : "—"}</span>
                <span className="text-[10px] text-muted-foreground">Meta</span>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex flex-col items-center p-4">
                <TrendingDown className={`h-6 w-6 mb-1 ${weightDelta !== null && weightDelta < 0 ? "text-wellness-green" : "text-wellness-pink"}`} />
                <span className="text-lg font-bold">{weightDelta !== null ? `${weightDelta > 0 ? "+" : ""}${weightDelta.toFixed(1)}kg` : "—"}</span>
                <span className="text-[10px] text-muted-foreground">Variação</span>
              </CardContent>
            </Card>
          </div>

          {/* Period selector */}
          <div className="flex gap-2">
            {(["week", "month", "all"] as const).map(p => (
              <Button key={p} size="sm" variant={weightPeriod === p ? "default" : "outline"} onClick={() => setWeightPeriod(p)}>
                {p === "week" ? "Semana" : p === "month" ? "Mês" : "Tudo"}
              </Button>
            ))}
          </div>

          {/* Weight chart */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Gráfico de Peso</CardTitle>
            </CardHeader>
            <CardContent>
              {chartData.length < 2 ? (
                <p className="text-sm text-muted-foreground text-center py-8">Registre ao menos 2 pesos para ver o gráfico.</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis domain={["dataMin - 1", "dataMax + 1"]} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                    <Line type="monotone" dataKey="peso" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ fill: "hsl(var(--primary))", r: 4 }} />
                    {goalWeight && <ReferenceLine y={goalWeight} stroke="hsl(var(--accent))" strokeDasharray="5 5" label={{ value: `Meta ${goalWeight}kg`, fill: "hsl(var(--accent))", fontSize: 11 }} />}
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Weight history */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Histórico</CardTitle>
            </CardHeader>
            <CardContent>
              {weights.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum registro de peso.</p>
              ) : (
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {[...weights].reverse().slice(0, 20).map(w => (
                    <div key={w.log_date} className="flex justify-between rounded-lg bg-secondary px-4 py-2">
                      <span className="text-sm text-muted-foreground">{new Date(w.log_date + "T00:00:00").toLocaleDateString("pt-BR")}</span>
                      <span className="font-semibold">{w.weight} kg</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* MEASUREMENTS TAB */}
        <TabsContent value="measures" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Registrar Medidas (cm)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: "waist", label: "Cintura" },
                  { key: "hip", label: "Quadril" },
                  { key: "chest", label: "Peito" },
                  { key: "arm", label: "Braço" },
                  { key: "thigh", label: "Coxa" },
                ].map(f => (
                  <div key={f.key}>
                    <Label className="text-xs">{f.label}</Label>
                    <Input type="number" placeholder="cm" step="0.1" value={(newMeasure as any)[f.key]}
                      onChange={e => setNewMeasure(prev => ({ ...prev, [f.key]: e.target.value }))} />
                  </div>
                ))}
              </div>
              <Button onClick={saveMeasurement} className="w-full"><Plus className="h-4 w-4 mr-1" /> Salvar Medidas</Button>
            </CardContent>
          </Card>

          {/* Measurement chart */}
          {measureChartData.length >= 2 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Evolução das Medidas</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={measureChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                    <Line type="monotone" dataKey="cintura" stroke="hsl(var(--wellness-orange))" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="quadril" stroke="hsl(var(--wellness-blue))" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="peito" stroke="hsl(var(--wellness-green))" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="braço" stroke="hsl(var(--wellness-purple))" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="coxa" stroke="hsl(var(--wellness-pink))" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap gap-3 mt-2 justify-center text-xs">
                  <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-wellness-orange inline-block rounded" /> Cintura</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-wellness-blue inline-block rounded" /> Quadril</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-wellness-green inline-block rounded" /> Peito</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-wellness-purple inline-block rounded" /> Braço</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-wellness-pink inline-block rounded" /> Coxa</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* History */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Histórico de Medidas</CardTitle></CardHeader>
            <CardContent>
              {measurements.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma medida registrada.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-muted-foreground">
                        <th className="pb-2 text-left font-medium">Data</th>
                        <th className="pb-2 text-right font-medium">Cin.</th>
                        <th className="pb-2 text-right font-medium">Qua.</th>
                        <th className="pb-2 text-right font-medium">Pei.</th>
                        <th className="pb-2 text-right font-medium">Bra.</th>
                        <th className="pb-2 text-right font-medium">Cox.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {measurements.slice(0, 15).map(m => (
                        <tr key={m.id} className="border-b last:border-0">
                          <td className="py-2">{new Date(m.measurement_date + "T00:00:00").toLocaleDateString("pt-BR")}</td>
                          <td className="py-2 text-right">{m.waist_cm ?? "—"}</td>
                          <td className="py-2 text-right">{m.hip_cm ?? "—"}</td>
                          <td className="py-2 text-right">{m.chest_cm ?? "—"}</td>
                          <td className="py-2 text-right">{m.arm_cm ?? "—"}</td>
                          <td className="py-2 text-right">{m.thigh_cm ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* PHOTOS TAB */}
        <TabsContent value="photos" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Adicionar Foto</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Button size="sm" variant={photoType === "initial" ? "default" : "outline"} onClick={() => setPhotoType("initial")}>Foto Inicial</Button>
                <Button size="sm" variant={photoType === "progress" ? "default" : "outline"} onClick={() => setPhotoType("progress")}>Progresso</Button>
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={uploadPhoto} />
              <Button onClick={() => fileRef.current?.click()} className="w-full" disabled={uploading}>
                <Camera className="h-4 w-4 mr-2" /> {uploading ? "Enviando..." : "Escolher Foto"}
              </Button>
            </CardContent>
          </Card>

          {/* Photo timeline */}
          {photos.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center">
                <Camera className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Adicione fotos para acompanhar sua evolução visual.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {/* Before/After comparison */}
              {photos.some(p => p.photo_type === "initial") && photos.some(p => p.photo_type === "progress") && (
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-base">Antes & Depois</CardTitle></CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <img src={photos.find(p => p.photo_type === "initial")!.photo_url} alt="Antes" className="rounded-lg w-full aspect-[3/4] object-cover" />
                        <p className="text-xs text-center text-muted-foreground">
                          Início — {photos.find(p => p.photo_type === "initial")!.weight_at_time ? `${photos.find(p => p.photo_type === "initial")!.weight_at_time}kg` : ""}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <img src={photos.filter(p => p.photo_type === "progress").at(-1)?.photo_url || photos[0].photo_url} alt="Depois" className="rounded-lg w-full aspect-[3/4] object-cover" />
                        <p className="text-xs text-center text-muted-foreground">
                          Atual — {photos[0].weight_at_time ? `${photos[0].weight_at_time}kg` : ""}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Timeline */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-base">Linha do Tempo</CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {photos.map(p => (
                      <div key={p.id} className="flex gap-3 items-start">
                        <div className="relative flex-shrink-0">
                          <img src={p.photo_url} alt="Progresso" className="rounded-lg w-20 h-20 object-cover" />
                          <span className={`absolute -top-1 -left-1 text-[9px] px-1.5 py-0.5 rounded-full font-medium ${p.photo_type === "initial" ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground"}`}>
                            {p.photo_type === "initial" ? "Início" : "Progresso"}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{new Date(p.photo_date + "T00:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })}</p>
                          {p.weight_at_time && <p className="text-xs text-muted-foreground">Peso: {p.weight_at_time}kg</p>}
                          {p.notes && <p className="text-xs text-muted-foreground mt-1">{p.notes}</p>}
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deletePhoto(p.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
