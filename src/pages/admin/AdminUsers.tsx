import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { logAdminAction } from "@/lib/adminLogger";
import { Search, Eye, Edit, UserX, UserCheck, Trash2, UserPlus, KeyRound, Mail } from "lucide-react";
import { Label } from "@/components/ui/label";

interface UserProfile {
  id: string; name: string; active: boolean; created_at: string;
  current_weight: number | null; goal_weight: number | null;
  main_goal: string | null; plan_type: string; age: number | null;
  sex: string | null; activity_level: string | null;
}

export default function AdminUsers() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [filtered, setFiltered] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [invitePlan, setInvitePlan] = useState("free");
  const [inviteRole, setInviteRole] = useState("student");
  const [passwordUser, setPasswordUser] = useState<UserProfile | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => { loadUsers(); }, []);

  useEffect(() => {
    let result = users;
    if (search) result = result.filter(u => u.name.toLowerCase().includes(search.toLowerCase()));
    if (statusFilter !== "all") result = result.filter(u => statusFilter === "active" ? u.active : !u.active);
    if (planFilter !== "all") result = result.filter(u => u.plan_type === planFilter);
    setFiltered(result);
  }, [users, search, statusFilter, planFilter]);

  const loadUsers = async () => {
    const { data } = await supabase.from("profiles")
      .select("id, name, active, created_at, current_weight, goal_weight, main_goal, plan_type, age, sex, activity_level")
      .order("created_at", { ascending: false });
    if (data) { setUsers(data as UserProfile[]); setFiltered(data as UserProfile[]); }
  };

  const toggleActive = async (u: UserProfile) => {
    await supabase.from("profiles").update({ active: !u.active }).eq("id", u.id);
    await logAdminAction(u.active ? "deactivate" : "activate", "user", u.id);
    toast({ title: u.active ? "Usuário desativado" : "Usuário ativado" });
    loadUsers();
  };

  const updatePlan = async (userId: string, plan: string) => {
    await supabase.from("profiles").update({ plan_type: plan }).eq("id", userId);
    await logAdminAction("update_plan", "user", userId, { plan });
    toast({ title: "Plano atualizado" });
    loadUsers();
    setEditingUser(null);
  };

  const deleteUser = async (userId: string) => {
    if (!confirm("Tem certeza? Esta ação é irreversível.")) return;
    await supabase.from("profiles").delete().eq("id", userId);
    await logAdminAction("delete", "user", userId);
    toast({ title: "Usuário removido" });
    loadUsers();
  };

  const updatePassword = async () => {
    if (!passwordUser || !newPassword || newPassword.length < 6) {
      toast({ title: "Senha deve ter no mínimo 6 caracteres", variant: "destructive" });
      return;
    }
    setPasswordLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("admin-user-password", {
        body: { action: "update_password", userId: passwordUser.id, newPassword },
      });
      if (error || data?.error) {
        toast({ title: "Erro", description: data?.error || error?.message, variant: "destructive" });
      } else {
        toast({ title: "Senha atualizada! ✅" });
        await logAdminAction("update_password", "user", passwordUser.id);
        setShowPasswordDialog(false);
        setNewPassword("");
      }
    } catch {
      toast({ title: "Erro ao atualizar senha", variant: "destructive" });
    }
    setPasswordLoading(false);
  };

  const sendResetLink = async (user: UserProfile) => {
    // We need the user's email - fetch from auth via edge function
    try {
      const { data, error } = await supabase.functions.invoke("admin-user-password", {
        body: { action: "send_reset_link", email: "", userId: user.id },
      });
      // We don't have the email here directly, so let's use a prompt
      const email = prompt("Digite o email do usuário para enviar o link de redefinição:");
      if (!email) return;
      
      const res = await supabase.functions.invoke("admin-user-password", {
        body: { action: "send_reset_link", email },
      });
      if (res.error || res.data?.error) {
        toast({ title: "Erro", description: res.data?.error || res.error?.message, variant: "destructive" });
      } else {
        toast({ title: "Link enviado! ✅", description: `Email de redefinição enviado para ${email}` });
        await logAdminAction("send_reset_link", "user", user.id, { email });
      }
    } catch {
      toast({ title: "Erro ao enviar link", variant: "destructive" });
    }
  };

  const inviteUser = async () => {
    if (!inviteEmail.trim()) return;
    // Use Supabase Admin API via edge function or just create a signUp link
    // For now, we generate a magic link invite via the auth API
    const { data, error } = await supabase.auth.signUp({
      email: inviteEmail.trim(),
      password: Math.random().toString(36).slice(-12) + "A1!",
      options: {
        data: { name: inviteName || inviteEmail.split("@")[0] },
      },
    });

    if (error) {
      toast({ title: "Erro ao criar usuário", description: error.message, variant: "destructive" });
      return;
    }

    if (data.user) {
      // Update plan type
      await supabase.from("profiles").update({ plan_type: invitePlan }).eq("id", data.user.id);
      // Add role
      if (inviteRole === "admin") {
        await supabase.from("user_roles").insert({ user_id: data.user.id, role: "admin" as any });
      }
      await logAdminAction("invite", "user", data.user.id, { email: inviteEmail, plan: invitePlan, role: inviteRole });
    }

    toast({ title: "Usuário criado! ✅", description: `${inviteEmail} foi adicionado com plano ${planLabels[invitePlan]}` });
    setShowInvite(false);
    setInviteEmail(""); setInviteName(""); setInvitePlan("free"); setInviteRole("student");
    loadUsers();
  };

  const goalLabels: Record<string, string> = {
    lose_weight: "Emagrecer", maintain: "Manter", gain_muscle: "Ganhar massa", improve_habits: "Hábitos",
  };
  const planLabels: Record<string, string> = {
    free: "Gratuito", premium: "Premium", student: "Aluno", vip: "VIP",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">👥 Gestão de Usuários</h1>
        <Button onClick={() => setShowInvite(true)}>
          <UserPlus className="h-4 w-4 mr-1" /> Novo Usuário
        </Button>
      </div>

      {/* Invite dialog */}
      <Dialog open={showInvite} onOpenChange={setShowInvite}>
        <DialogContent>
          <DialogHeader><DialogTitle>Adicionar Novo Usuário</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-sm">Email *</Label>
              <Input placeholder="email@exemplo.com" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} />
            </div>
            <div>
              <Label className="text-sm">Nome</Label>
              <Input placeholder="Nome do usuário" value={inviteName} onChange={e => setInviteName(e.target.value)} />
            </div>
            <div>
              <Label className="text-sm">Plano</Label>
              <Select value={invitePlan} onValueChange={setInvitePlan}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Gratuito</SelectItem>
                  <SelectItem value="premium">Premium</SelectItem>
                  <SelectItem value="student">Aluno</SelectItem>
                  <SelectItem value="vip">VIP</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm">Tipo de acesso</Label>
              <Select value={inviteRole} onValueChange={setInviteRole}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="student">Usuário comum</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={inviteUser} className="w-full" disabled={!inviteEmail.trim()}>
              <UserPlus className="h-4 w-4 mr-1" /> Criar Usuário
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar por nome..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="active">Ativos</SelectItem>
            <SelectItem value="inactive">Inativos</SelectItem>
          </SelectContent>
        </Select>
        <Select value={planFilter} onValueChange={setPlanFilter}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Plano" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="free">Gratuito</SelectItem>
            <SelectItem value="premium">Premium</SelectItem>
            <SelectItem value="student">Aluno</SelectItem>
            <SelectItem value="vip">VIP</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <p className="text-sm text-muted-foreground">{filtered.length} usuário(s)</p>

      <div className="space-y-2">
        {filtered.map((u) => (
          <Card key={u.id}>
            <CardContent className="flex items-center justify-between p-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium truncate">{u.name || "Sem nome"}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${u.active ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>
                    {u.active ? "Ativo" : "Inativo"}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
                    {planLabels[u.plan_type] || u.plan_type}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {u.current_weight ? `${u.current_weight}kg` : "—"} · {goalLabels[u.main_goal || ""] || "—"} · {new Date(u.created_at).toLocaleDateString("pt-BR")}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="icon" variant="ghost" onClick={() => setSelectedUser(u)}><Eye className="h-4 w-4" /></Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Perfil: {selectedUser?.name}</DialogTitle></DialogHeader>
                    {selectedUser && (
                      <div className="space-y-2 text-sm">
                        <p><strong>ID:</strong> {selectedUser.id}</p>
                        <p><strong>Idade:</strong> {selectedUser.age || "—"}</p>
                        <p><strong>Sexo:</strong> {selectedUser.sex || "—"}</p>
                        <p><strong>Peso:</strong> {selectedUser.current_weight || "—"} kg</p>
                        <p><strong>Meta:</strong> {selectedUser.goal_weight || "—"} kg</p>
                        <p><strong>Objetivo:</strong> {goalLabels[selectedUser.main_goal || ""] || "—"}</p>
                        <p><strong>Nível atividade:</strong> {selectedUser.activity_level || "—"}</p>
                        <p><strong>Plano:</strong> {planLabels[selectedUser.plan_type] || selectedUser.plan_type}</p>
                        <p><strong>Cadastro:</strong> {new Date(selectedUser.created_at).toLocaleString("pt-BR")}</p>
                      </div>
                    )}
                  </DialogContent>
                </Dialog>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="icon" variant="ghost" onClick={() => setEditingUser(u)}><Edit className="h-4 w-4" /></Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Editar Plano: {editingUser?.name}</DialogTitle></DialogHeader>
                    {editingUser && (
                      <Select defaultValue={editingUser.plan_type} onValueChange={(v) => updatePlan(editingUser.id, v)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="free">Gratuito</SelectItem>
                          <SelectItem value="premium">Premium</SelectItem>
                          <SelectItem value="student">Aluno</SelectItem>
                          <SelectItem value="vip">VIP</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </DialogContent>
                </Dialog>
                <Button size="icon" variant="ghost" title="Alterar senha" onClick={() => { setPasswordUser(u); setNewPassword(""); setShowPasswordDialog(true); }}>
                  <KeyRound className="h-4 w-4 text-amber-500" />
                </Button>
                <Button size="icon" variant="ghost" title="Enviar link de redefinição" onClick={() => sendResetLink(u)}>
                  <Mail className="h-4 w-4 text-blue-500" />
                </Button>
                <Button size="icon" variant="ghost" onClick={() => toggleActive(u)}>
                  {u.active ? <UserX className="h-4 w-4 text-destructive" /> : <UserCheck className="h-4 w-4 text-primary" />}
                </Button>
                <Button size="icon" variant="ghost" onClick={() => deleteUser(u.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">Nenhum usuário encontrado</p>}
      </div>

      {/* Password Dialog */}
      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Alterar Senha: {passwordUser?.name}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-sm">Nova Senha (mín. 6 caracteres)</Label>
              <Input
                type="password"
                placeholder="Digite a nova senha"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
              />
            </div>
            <Button onClick={updatePassword} className="w-full" disabled={passwordLoading || newPassword.length < 6}>
              <KeyRound className="h-4 w-4 mr-1" /> {passwordLoading ? "Salvando..." : "Atualizar Senha"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
