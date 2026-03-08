import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { logAdminAction } from "@/lib/adminLogger";
import { Plus, Edit, Trash2, Users, Trophy } from "lucide-react";

interface Challenge {
  id: string;
  title: string;
  description: string | null;
  challenge_type: string;
  duration_days: number;
  goal_value: number;
  active: boolean;
  icon: string | null;
  created_at: string;
}

interface Participant {
  id: string;
  user_id: string;
  progress: number;
  completed: boolean;
}

export default function AdminChallenges() {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [participants, setParticipants] = useState<Record<string, Participant[]>>({});
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Challenge | null>(null);
  const [form, setForm] = useState({
    title: "", description: "", challenge_type: "water", duration_days: 7,
    goal_value: 1, active: true, icon: "🏆",
  });
  const { toast } = useToast();

  useEffect(() => { load(); }, []);

  const load = async () => {
    const { data } = await supabase.from("challenges").select("*").order("created_at", { ascending: false });
    if (data) {
      setChallenges(data);
      // Load participants for each
      const partMap: Record<string, Participant[]> = {};
      for (const c of data) {
        const { data: parts } = await supabase.from("challenge_participants").select("*").eq("challenge_id", c.id);
        if (parts) partMap[c.id] = parts;
      }
      setParticipants(partMap);
    }
  };

  const save = async () => {
    if (editing) {
      await supabase.from("challenges").update(form).eq("id", editing.id);
      await logAdminAction("update", "challenge", editing.id);
    } else {
      await supabase.from("challenges").insert(form);
      await logAdminAction("create", "challenge");
    }
    toast({ title: "Desafio salvo" });
    setShowForm(false);
    setEditing(null);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Remover desafio?")) return;
    await supabase.from("challenge_participants").delete().eq("challenge_id", id);
    await supabase.from("challenges").delete().eq("id", id);
    await logAdminAction("delete", "challenge", id);
    toast({ title: "Desafio removido" });
    load();
  };

  const toggle = async (c: Challenge) => {
    await supabase.from("challenges").update({ active: !c.active }).eq("id", c.id);
    await logAdminAction(c.active ? "deactivate" : "activate", "challenge", c.id);
    load();
  };

  const openEdit = (c: Challenge) => {
    setEditing(c);
    setForm({
      title: c.title, description: c.description || "", challenge_type: c.challenge_type,
      duration_days: c.duration_days, goal_value: c.goal_value, active: c.active, icon: c.icon || "🏆",
    });
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">🏆 Gestão de Desafios</h1>
        <Button onClick={() => { setEditing(null); setForm({ title: "", description: "", challenge_type: "water", duration_days: 7, goal_value: 1, active: true, icon: "🏆" }); setShowForm(true); }}>
          <Plus className="h-4 w-4 mr-1" /> Novo Desafio
        </Button>
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Editar" : "Novo"} Desafio</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Ícone (emoji)" value={form.icon} onChange={e => setForm({ ...form, icon: e.target.value })} />
            <Input placeholder="Título" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            <Textarea placeholder="Descrição" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            <Input placeholder="Tipo (water, meals, steps, fasting)" value={form.challenge_type} onChange={e => setForm({ ...form, challenge_type: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Duração (dias)</Label><Input type="number" value={form.duration_days} onChange={e => setForm({ ...form, duration_days: Number(e.target.value) })} /></div>
              <div><Label>Meta</Label><Input type="number" value={form.goal_value} onChange={e => setForm({ ...form, goal_value: Number(e.target.value) })} /></div>
            </div>
            <div className="flex items-center gap-2"><Switch checked={form.active} onCheckedChange={v => setForm({ ...form, active: v })} /><Label>Ativo</Label></div>
            <Button onClick={save} className="w-full">Salvar</Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="space-y-3">
        {challenges.map((c) => {
          const parts = participants[c.id] || [];
          const completed = parts.filter(p => p.completed).length;
          const rate = parts.length > 0 ? (completed / parts.length) * 100 : 0;
          return (
            <Card key={c.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg">{c.icon}</span>
                      <p className="font-medium">{c.title}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${c.active ? 'bg-emerald-100 text-emerald-700' : 'bg-secondary text-muted-foreground'}`}>
                        {c.active ? "Ativo" : "Inativo"}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{c.description}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {parts.length} participantes</span>
                      <span className="flex items-center gap-1"><Trophy className="h-3 w-3" /> {completed} concluídos ({rate.toFixed(0)}%)</span>
                      <span>{c.duration_days} dias</span>
                    </div>
                    {parts.length > 0 && <Progress value={rate} className="h-1.5 mt-2" />}
                  </div>
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" onClick={() => toggle(c)}>
                      {c.active ? <span className="text-xs">⏸</span> : <span className="text-xs">▶</span>}
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => openEdit(c)}><Edit className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => remove(c.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {challenges.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">Nenhum desafio cadastrado</p>}
      </div>
    </div>
  );
}
