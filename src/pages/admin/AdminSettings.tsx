import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { HardDrive, Trash2, Image, MessageSquare, Save, Play } from "lucide-react";
import { toast } from "sonner";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

interface StorageStats {
  totalPosts: number;
  postsWithImages: number;
  totalComments: number;
  totalLikes: number;
  totalRecipes: number;
  totalMealPhotos: number;
  totalProgressPhotos: number;
}

const SUPABASE_PRO_STORAGE_GB = 100; // Pro plan limit
const SUPABASE_FREE_STORAGE_GB = 1;  // Free plan limit

export default function AdminSettings() {
  const [retentionDays, setRetentionDays] = useState("0");
  const [cleanupEnabled, setCleanupEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [runningCleanup, setRunningCleanup] = useState(false);
  const [stats, setStats] = useState<StorageStats>({
    totalPosts: 0, postsWithImages: 0, totalComments: 0,
    totalLikes: 0, totalRecipes: 0, totalMealPhotos: 0, totalProgressPhotos: 0,
  });
  const [estimatedStorageMB, setEstimatedStorageMB] = useState(0);
  const [storageLimitGB, setStorageLimitGB] = useState(SUPABASE_FREE_STORAGE_GB);

  useEffect(() => {
    loadSettings();
    loadStorageStats();
  }, []);

  const loadSettings = async () => {
    const { data } = await supabase
      .from("app_settings" as any)
      .select("value")
      .eq("key", "cleanup_retention_days")
      .single();
    if (data) {
      const days = (data as any).value;
      setRetentionDays(days);
      setCleanupEnabled(parseInt(days) > 0);
    }
  };

  const loadStorageStats = async () => {
    const [postsRes, postsImgRes, commentsRes, likesRes, recipesRes, mealsRes, progressRes] = await Promise.all([
      supabase.from("community_posts").select("id", { count: "exact", head: true }),
      supabase.from("community_posts").select("id", { count: "exact", head: true }).not("image_url", "is", null),
      supabase.from("post_comments").select("id", { count: "exact", head: true }),
      supabase.from("post_likes").select("id", { count: "exact", head: true }),
      supabase.from("recipes").select("id", { count: "exact", head: true }),
      supabase.from("meals").select("id", { count: "exact", head: true }).not("photo_url", "is", null),
      supabase.from("progress_photos").select("id", { count: "exact", head: true }),
    ]);

    const s: StorageStats = {
      totalPosts: postsRes.count || 0,
      postsWithImages: postsImgRes.count || 0,
      totalComments: commentsRes.count || 0,
      totalLikes: likesRes.count || 0,
      totalRecipes: recipesRes.count || 0,
      totalMealPhotos: mealsRes.count || 0,
      totalProgressPhotos: progressRes.count || 0,
    };
    setStats(s);

    // Estimate: avg 500KB per photo
    const totalPhotos = s.postsWithImages + s.totalMealPhotos + s.totalProgressPhotos;
    const estimated = (totalPhotos * 0.5); // MB
    setEstimatedStorageMB(estimated);
  };

  const saveSettings = async () => {
    setSaving(true);
    const value = cleanupEnabled ? retentionDays : "0";
    await supabase
      .from("app_settings" as any)
      .update({ value, updated_at: new Date().toISOString() } as any)
      .eq("key", "cleanup_retention_days");
    setSaving(false);
    toast.success("Configurações salvas! ✅");
  };

  const runCleanupNow = async () => {
    setRunningCleanup(true);
    try {
      const { data, error } = await supabase.functions.invoke("cleanup-old-posts");
      if (error) throw error;
      toast.success(`Limpeza concluída! ${data.deleted || 0} posts removidos`);
      loadStorageStats();
    } catch (e: any) {
      toast.error("Erro ao executar limpeza: " + e.message);
    }
    setRunningCleanup(false);
  };

  const storagePercent = Math.min((estimatedStorageMB / (storageLimitGB * 1024)) * 100, 100);

  const pieData = [
    { name: "Posts (Feed)", value: stats.postsWithImages, color: "hsl(var(--primary))" },
    { name: "Fotos Refeições", value: stats.totalMealPhotos, color: "hsl(262, 80%, 50%)" },
    { name: "Fotos Evolução", value: stats.totalProgressPhotos, color: "hsl(142, 76%, 36%)" },
  ].filter(d => d.value > 0);

  const totalPhotos = stats.postsWithImages + stats.totalMealPhotos + stats.totalProgressPhotos;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">⚙️ Configurações</h1>

      {/* Storage Overview */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <HardDrive className="h-4 w-4" /> Uso de Armazenamento
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Estimativa de uso</span>
                <span className="font-medium">{estimatedStorageMB.toFixed(1)} MB / {storageLimitGB} GB</span>
              </div>
              <Progress value={storagePercent} className="h-3" />
              <p className="text-xs text-muted-foreground mt-1">
                {storagePercent < 50 ? "✅ Uso saudável" : storagePercent < 80 ? "⚠️ Atenção ao crescimento" : "🚨 Próximo do limite!"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Label className="text-xs">Plano:</Label>
              <Button
                variant={storageLimitGB === SUPABASE_FREE_STORAGE_GB ? "default" : "outline"}
                size="sm" className="text-xs h-7"
                onClick={() => setStorageLimitGB(SUPABASE_FREE_STORAGE_GB)}
              >Free (1GB)</Button>
              <Button
                variant={storageLimitGB === SUPABASE_PRO_STORAGE_GB ? "default" : "outline"}
                size="sm" className="text-xs h-7"
                onClick={() => setStorageLimitGB(SUPABASE_PRO_STORAGE_GB)}
              >Pro (100GB)</Button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="text-center p-2 rounded-lg bg-secondary">
                <p className="text-2xl font-bold">{totalPhotos}</p>
                <p className="text-xs text-muted-foreground">Total de Fotos</p>
              </div>
              <div className="text-center p-2 rounded-lg bg-secondary">
                <p className="text-2xl font-bold">{estimatedStorageMB.toFixed(0)}</p>
                <p className="text-xs text-muted-foreground">MB estimado</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Image className="h-4 w-4" /> Distribuição de Fotos
            </CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                    label={({ name, value }) => `${value}`}
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[200px] text-sm text-muted-foreground">
                Nenhuma foto encontrada ainda
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Data counts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: MessageSquare, label: "Posts", value: stats.totalPosts, color: "text-primary" },
          { icon: Image, label: "Posts c/ Foto", value: stats.postsWithImages, color: "text-violet-500" },
          { label: "Comentários", value: stats.totalComments, color: "text-blue-500" },
          { label: "Curtidas", value: stats.totalLikes, color: "text-red-500" },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="flex flex-col items-center p-3 text-center">
              <span className={`text-xl font-bold ${item.color}`}>{item.value}</span>
              <span className="text-xs text-muted-foreground">{item.label}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Cleanup Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Trash2 className="h-4 w-4" /> Limpeza Automática de Posts
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Ativar limpeza automática</p>
              <p className="text-xs text-muted-foreground">Remove posts e fotos do feed após o período definido</p>
            </div>
            <Switch checked={cleanupEnabled} onCheckedChange={setCleanupEnabled} />
          </div>

          {cleanupEnabled && (
            <div className="space-y-3 pt-2 border-t">
              <div>
                <Label className="text-sm">Manter posts por (dias)</Label>
                <Input
                  type="number"
                  min={1}
                  max={365}
                  value={retentionDays}
                  onChange={(e) => setRetentionDays(e.target.value)}
                  className="w-32 mt-1"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Posts com mais de {retentionDays} dias serão apagados automaticamente (roda todo dia às 3h)
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {[7, 15, 30, 60, 90].map(d => (
                  <Badge
                    key={d}
                    variant={retentionDays === String(d) ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => setRetentionDays(String(d))}
                  >
                    {d} dias
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <Button onClick={saveSettings} disabled={saving} className="gap-2">
              <Save className="h-3.5 w-3.5" />
              {saving ? "Salvando..." : "Salvar"}
            </Button>
            {cleanupEnabled && (
              <Button variant="outline" onClick={runCleanupNow} disabled={runningCleanup} className="gap-2">
                <Play className="h-3.5 w-3.5" />
                {runningCleanup ? "Executando..." : "Executar Agora"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
