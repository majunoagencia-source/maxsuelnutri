import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Activity, UtensilsCrossed, Video, Trophy, Apple, MessageSquare, Megaphone, AlertTriangle } from "lucide-react";

interface Stats {
  totalUsers: number;
  activeToday: number;
  activeWeek: number;
  activeMonth: number;
  newUsersWeek: number;
  totalPosts: number;
  reportedPosts: number;
  totalRecipes: number;
  totalCourses: number;
  activeChallenges: number;
  totalFoods: number;
  totalAnnouncements: number;
}

export default function Admin() {
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0, activeToday: 0, activeWeek: 0, activeMonth: 0, newUsersWeek: 0,
    totalPosts: 0, reportedPosts: 0, totalRecipes: 0, totalCourses: 0,
    activeChallenges: 0, totalFoods: 0, totalAnnouncements: 0,
  });
  const [recentPosts, setRecentPosts] = useState<any[]>([]);
  const [inactiveUsers, setInactiveUsers] = useState(0);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    const today = new Date().toISOString().split("T")[0];
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0];
    const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().split("T")[0];

    const [usersRes, todayRes, weekLogRes, monthLogRes, newUsersRes, postsRes, reportedRes, recipesRes, coursesRes, challengesRes, foodsRes, announcementsRes, recentPostsRes] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("daily_logs").select("user_id", { count: "exact", head: true }).eq("log_date", today),
      supabase.from("daily_logs").select("user_id", { count: "exact", head: true }).gte("log_date", weekAgo),
      supabase.from("daily_logs").select("user_id", { count: "exact", head: true }).gte("log_date", monthAgo),
      supabase.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", weekAgo),
      supabase.from("community_posts").select("id", { count: "exact", head: true }),
      supabase.from("community_posts").select("id", { count: "exact", head: true }).gt("report_count", 0),
      supabase.from("recipes").select("id", { count: "exact", head: true }),
      supabase.from("courses").select("id", { count: "exact", head: true }),
      supabase.from("challenges").select("id", { count: "exact", head: true }).eq("active", true),
      supabase.from("foods").select("id", { count: "exact", head: true }),
      supabase.from("announcements").select("id", { count: "exact", head: true }).eq("active", true),
      supabase.from("community_posts").select("id, content, activity_type, created_at, status, report_count").order("created_at", { ascending: false }).limit(5),
    ]);

    setStats({
      totalUsers: usersRes.count || 0,
      activeToday: todayRes.count || 0,
      activeWeek: weekLogRes.count || 0,
      activeMonth: monthLogRes.count || 0,
      newUsersWeek: newUsersRes.count || 0,
      totalPosts: postsRes.count || 0,
      reportedPosts: reportedRes.count || 0,
      totalRecipes: recipesRes.count || 0,
      totalCourses: coursesRes.count || 0,
      activeChallenges: challengesRes.count || 0,
      totalFoods: foodsRes.count || 0,
      totalAnnouncements: announcementsRes.count || 0,
    });

    if (recentPostsRes.data) setRecentPosts(recentPostsRes.data);

    // Inactive users (no log in 7 days)
    const { data: allUsers } = await supabase.from("profiles").select("id");
    const { data: activeIds } = await supabase.from("daily_logs").select("user_id").gte("log_date", weekAgo);
    const activeSet = new Set(activeIds?.map(a => a.user_id) || []);
    setInactiveUsers((allUsers?.length || 0) - activeSet.size);
  };

  const statCards = [
    { icon: Users, label: "Usuários", value: stats.totalUsers, color: "text-primary" },
    { icon: Activity, label: "Ativos Hoje", value: stats.activeToday, color: "text-emerald-500" },
    { icon: Activity, label: "Ativos Semana", value: stats.activeWeek, color: "text-emerald-400" },
    { icon: Activity, label: "Ativos Mês", value: stats.activeMonth, color: "text-emerald-300" },
    { icon: Users, label: "Novos (7d)", value: stats.newUsersWeek, color: "text-blue-500" },
    { icon: MessageSquare, label: "Publicações", value: stats.totalPosts, color: "text-violet-500" },
    { icon: AlertTriangle, label: "Denunciadas", value: stats.reportedPosts, color: "text-destructive" },
    { icon: UtensilsCrossed, label: "Receitas", value: stats.totalRecipes, color: "text-orange-500" },
    { icon: Video, label: "Videoaulas", value: stats.totalCourses, color: "text-pink-500" },
    { icon: Trophy, label: "Desafios Ativos", value: stats.activeChallenges, color: "text-yellow-500" },
    { icon: Apple, label: "Alimentos", value: stats.totalFoods, color: "text-green-500" },
    { icon: Megaphone, label: "Comunicados", value: stats.totalAnnouncements, color: "text-cyan-500" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">📊 Dashboard Geral</h1>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {statCards.map((c) => (
          <Card key={c.label}>
            <CardContent className="flex flex-col items-center p-4 text-center">
              <c.icon className={`h-6 w-6 ${c.color} mb-1`} />
              <span className="text-2xl font-bold">{c.value}</span>
              <span className="text-xs text-muted-foreground">{c.label}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Alerts */}
      <Card className="border-destructive/30">
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-destructive" /> Alertas</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          {inactiveUsers > 0 && <p>⚠️ <strong>{inactiveUsers}</strong> usuários inativos há mais de 7 dias</p>}
          {stats.reportedPosts > 0 && <p>🚨 <strong>{stats.reportedPosts}</strong> postagens denunciadas aguardando análise</p>}
          {stats.activeChallenges === 0 && <p>📢 Nenhum desafio ativo no momento</p>}
          {inactiveUsers === 0 && stats.reportedPosts === 0 && <p className="text-muted-foreground">✅ Nenhum alerta no momento</p>}
        </CardContent>
      </Card>

      {/* Recent posts */}
      <Card>
        <CardHeader><CardTitle className="text-base">Publicações Recentes</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {recentPosts.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-lg bg-secondary p-3">
              <div>
                <p className="text-sm font-medium truncate max-w-xs">{p.content}</p>
                <p className="text-xs text-muted-foreground">{p.activity_type} · {new Date(p.created_at).toLocaleDateString("pt-BR")}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-0.5 rounded-full ${p.status === 'published' ? 'bg-emerald-100 text-emerald-700' : p.report_count > 0 ? 'bg-red-100 text-red-700' : 'bg-secondary text-muted-foreground'}`}>
                  {p.report_count > 0 ? `${p.report_count} denúncias` : p.status}
                </span>
              </div>
            </div>
          ))}
          {recentPosts.length === 0 && <p className="text-sm text-muted-foreground text-center py-2">Nenhuma publicação</p>}
        </CardContent>
      </Card>
    </div>
  );
}
