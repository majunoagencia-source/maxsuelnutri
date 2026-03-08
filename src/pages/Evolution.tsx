import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingDown, Scale, Droplets, Moon } from "lucide-react";

interface LogEntry {
  log_date: string;
  weight: number | null;
  water_ml: number;
  sleep_hours: number;
}

export default function Evolution() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<LogEntry[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("daily_logs")
      .select("log_date, weight, water_ml, sleep_hours")
      .eq("user_id", user.id)
      .order("log_date", { ascending: false })
      .limit(30)
      .then(({ data }) => {
        if (data) setLogs(data as LogEntry[]);
      });
  }, [user]);

  const weightLogs = logs.filter((l) => l.weight != null);
  const avgWater = logs.length ? Math.round(logs.reduce((s, l) => s + l.water_ml, 0) / logs.length) : 0;
  const avgSleep = logs.length ? (logs.reduce((s, l) => s + (l.sleep_hours || 0), 0) / logs.length).toFixed(1) : "0";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">📈 Evolução</h1>

      {/* Weight history */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Scale className="h-5 w-5 text-primary" /> Histórico de Peso
          </CardTitle>
        </CardHeader>
        <CardContent>
          {weightLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Registre seu peso no Diário para acompanhar a evolução.</p>
          ) : (
            <div className="space-y-2">
              {weightLogs.map((l) => (
                <div key={l.log_date} className="flex items-center justify-between rounded-lg bg-secondary px-4 py-2">
                  <span className="text-sm text-muted-foreground">
                    {new Date(l.log_date + "T00:00:00").toLocaleDateString("pt-BR")}
                  </span>
                  <span className="font-semibold">{l.weight} kg</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Averages */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="flex flex-col items-center p-6">
            <Droplets className="h-8 w-8 text-wellness-blue mb-2" />
            <span className="text-2xl font-bold">{avgWater}ml</span>
            <span className="text-xs text-muted-foreground">Média de água/dia</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center p-6">
            <Moon className="h-8 w-8 text-wellness-purple mb-2" />
            <span className="text-2xl font-bold">{avgSleep}h</span>
            <span className="text-xs text-muted-foreground">Média de sono/dia</span>
          </CardContent>
        </Card>
      </div>

      {/* Recent logs table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-primary" /> Últimos 30 dias
          </CardTitle>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum registro encontrado.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="pb-2 text-left font-medium">Data</th>
                    <th className="pb-2 text-right font-medium">Peso</th>
                    <th className="pb-2 text-right font-medium">Água</th>
                    <th className="pb-2 text-right font-medium">Sono</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.log_date} className="border-b last:border-0">
                      <td className="py-2">{new Date(l.log_date + "T00:00:00").toLocaleDateString("pt-BR")}</td>
                      <td className="py-2 text-right">{l.weight ? `${l.weight}kg` : "—"}</td>
                      <td className="py-2 text-right">{l.water_ml}ml</td>
                      <td className="py-2 text-right">{l.sleep_hours}h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
