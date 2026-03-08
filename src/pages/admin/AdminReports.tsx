import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";

export default function AdminReports() {
  const [userGrowth, setUserGrowth] = useState<{ date: string; count: number }[]>([]);
  const [engagement, setEngagement] = useState<{ label: string; value: number }[]>([]);

  useEffect(() => { loadReports(); }, []);

  const loadReports = async () => {
    // User growth last 30 days
    const { data: profiles } = await supabase.from("profiles").select("created_at").order("created_at");
    if (profiles) {
      const growth: Record<string, number> = {};
      const now = new Date();
      for (let i = 29; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        growth[d.toISOString().split("T")[0]] = 0;
      }
      let cumulative = 0;
      profiles.forEach(p => {
        const d = p.created_at.split("T")[0];
        cumulative++;
        if (d in growth) growth[d] = cumulative;
      });
      // Fill forward
      let last = 0;
      const growthArr = Object.entries(growth).map(([date, count]) => {
        if (count > 0) last = count;
        else count = last;
        return { date: date.slice(5), count };
      });
      setUserGrowth(growthArr);
    }

    // Engagement metrics
    const [postsRes, mealsRes, activitiesRes, fastingRes, sleepRes] = await Promise.all([
      supabase.from("community_posts").select("id", { count: "exact", head: true }),
      supabase.from("meals").select("id", { count: "exact", head: true }),
      supabase.from("activities").select("id", { count: "exact", head: true }),
      supabase.from("fasting_sessions").select("id", { count: "exact", head: true }),
      supabase.from("sleep_logs").select("id", { count: "exact", head: true }),
    ]);

    setEngagement([
      { label: "Posts", value: postsRes.count || 0 },
      { label: "Refeições", value: mealsRes.count || 0 },
      { label: "Atividades", value: activitiesRes.count || 0 },
      { label: "Jejuns", value: fastingRes.count || 0 },
      { label: "Sono", value: sleepRes.count || 0 },
    ]);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">📈 Relatórios & Métricas</h1>

      <Card>
        <CardHeader><CardTitle className="text-base">Crescimento de Usuários (30 dias)</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={userGrowth}>
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Engajamento Total</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={engagement}>
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {engagement.map(e => (
          <Card key={e.label}>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold">{e.value}</p>
              <p className="text-xs text-muted-foreground">{e.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
