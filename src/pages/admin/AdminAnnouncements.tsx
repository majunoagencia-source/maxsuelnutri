import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { logAdminAction } from "@/lib/adminLogger";
import { Plus, Edit, Trash2, Megaphone } from "lucide-react";

interface Announcement {
  id: string;
  title: string;
  content: string;
  announcement_type: string;
  active: boolean;
  priority: number;
  created_at: string;
  expires_at: string | null;
}

const types = [
  { value: "general", label: "Geral" },
  { value: "new_course", label: "Nova Aula" },
  { value: "new_challenge", label: "Novo Desafio" },
  { value: "new_recipe", label: "Nova Receita" },
  { value: "banner", label: "Banner" },
];

export default function AdminAnnouncements() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [form, setForm] = useState({ title: "", content: "", announcement_type: "general", active: true, priority: 0 });
  const { toast } = useToast();

  useEffect(() => { load(); }, []);

  const load = async () => {
    const { data } = await supabase.from("announcements").select("*").order("priority", { ascending: false });
    if (data) setItems(data);
  };

  const save = async () => {
    if (editing) {
      await supabase.from("announcements").update(form).eq("id", editing.id);
      await logAdminAction("update", "announcement", editing.id);
    } else {
      await supabase.from("announcements").insert(form);
      await logAdminAction("create", "announcement");
    }
    toast({ title: "Comunicado salvo" });
    setShowForm(false);
    setEditing(null);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Remover comunicado?")) return;
    await supabase.from("announcements").delete().eq("id", id);
    await logAdminAction("delete", "announcement", id);
    toast({ title: "Removido" });
    load();
  };

  const openEdit = (a: Announcement) => {
    setEditing(a);
    setForm({ title: a.title, content: a.content, announcement_type: a.announcement_type, active: a.active, priority: a.priority });
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">📢 Comunicados</h1>
        <Button onClick={() => { setEditing(null); setForm({ title: "", content: "", announcement_type: "general", active: true, priority: 0 }); setShowForm(true); }}>
          <Plus className="h-4 w-4 mr-1" /> Novo
        </Button>
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Editar" : "Novo"} Comunicado</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Título" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            <Textarea placeholder="Conteúdo" value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} />
            <Select value={form.announcement_type} onValueChange={v => setForm({ ...form, announcement_type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{types.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
            </Select>
            <div><Label>Prioridade</Label><Input type="number" value={form.priority} onChange={e => setForm({ ...form, priority: Number(e.target.value) })} /></div>
            <div className="flex items-center gap-2"><Switch checked={form.active} onCheckedChange={v => setForm({ ...form, active: v })} /><Label>Ativo</Label></div>
            <Button onClick={save} className="w-full">Salvar</Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="space-y-2">
        {items.map((a) => (
          <Card key={a.id}>
            <CardContent className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <Megaphone className="h-5 w-5 text-primary shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm truncate">{a.title}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${a.active ? 'bg-emerald-100 text-emerald-700' : 'bg-secondary text-muted-foreground'}`}>
                      {a.active ? "Ativo" : "Inativo"}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">
                      {types.find(t => t.value === a.announcement_type)?.label || a.announcement_type}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{a.content}</p>
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(a)}><Edit className="h-3.5 w-3.5" /></Button>
                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => remove(a.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {items.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">Nenhum comunicado</p>}
      </div>
    </div>
  );
}
