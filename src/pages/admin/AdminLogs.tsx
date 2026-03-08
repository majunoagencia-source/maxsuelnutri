import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText } from "lucide-react";

interface LogEntry {
  id: string;
  admin_id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

const actionLabels: Record<string, string> = {
  create: "🟢 Criação",
  update: "🟡 Edição",
  delete: "🔴 Exclusão",
  activate: "✅ Ativação",
  deactivate: "⏸ Desativação",
  moderate: "🛡️ Moderação",
  update_plan: "💳 Plano",
};

export default function AdminLogs() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [entityFilter, setEntityFilter] = useState("all");

  useEffect(() => { load(); }, [entityFilter]);

  const load = async () => {
    let q = supabase.from("admin_logs").select("*").order("created_at", { ascending: false }).limit(200);
    if (entityFilter !== "all") q = q.eq("entity_type", entityFilter);
    const { data } = await q;
    if (data) setLogs(data as LogEntry[]);
  };

  const entities = ["user", "post", "comment", "recipe", "course", "lesson", "challenge", "food", "announcement"];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">📋 Logs Administrativos</h1>

      <Select value={entityFilter} onValueChange={setEntityFilter}>
        <SelectTrigger className="w-[160px]"><SelectValue placeholder="Tipo" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos</SelectItem>
          {entities.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
        </SelectContent>
      </Select>

      <Card>
        <CardContent className="p-0">
          <div className="divide-y">
            {logs.map((l) => (
              <div key={l.id} className="flex items-center gap-3 p-3">
                <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm">
                    <span className="font-medium">{actionLabels[l.action] || l.action}</span>
                    {" — "}
                    <span className="text-muted-foreground">{l.entity_type}</span>
                    {l.entity_id && <span className="text-xs text-muted-foreground"> ({l.entity_id.slice(0, 8)}...)</span>}
                  </p>
                  {Object.keys(l.details || {}).length > 0 && (
                    <p className="text-xs text-muted-foreground truncate">{JSON.stringify(l.details)}</p>
                  )}
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {new Date(l.created_at).toLocaleString("pt-BR")}
                </span>
              </div>
            ))}
            {logs.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">Nenhum log registrado</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
