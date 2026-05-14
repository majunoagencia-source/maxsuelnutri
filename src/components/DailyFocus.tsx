import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Focus, Plus } from "lucide-react";
import { toast } from "sonner";

export function DailyFocus() {
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [newItem, setNewItem] = useState("");

  const fetchFocus = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("agenda_focus")
      .select("*")
      .eq("focus_date", new Date().toISOString().split('T')[0])
      .order("priority");
    setItems(data || []);
  };

  useEffect(() => {
    fetchFocus();
  }, [user]);

  const addFocus = async () => {
    if (!newItem || items.length >= 3) return;
    const { error } = await supabase
      .from("agenda_focus")
      .insert({
        user_id: user?.id,
        title: newItem,
        priority: items.length + 1
      });
    
    if (error) {
      toast.error("Erro ao adicionar foco");
    } else {
      setNewItem("");
      fetchFocus();
    }
  };

  const toggleFocus = async (id: string, completed: boolean) => {
    const { error } = await supabase
      .from("agenda_focus")
      .update({ completed: !completed })
      .eq("id", id);
    if (!error) fetchFocus();
  };

  return (
    <Card className="border-none shadow-sm bg-gradient-to-br from-primary/5 to-transparent">
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-medium flex items-center gap-2 text-primary">
          <Focus className="h-4 w-4" /> Foco do Dia
        </CardTitle>
        <span className="text-[10px] text-muted-foreground">Máximo 3</span>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="flex items-center gap-3 p-2 rounded-lg bg-background/50 border border-primary/10 transition-all">
            <Checkbox checked={item.completed} onCheckedChange={() => toggleFocus(item.id, item.completed)} />
            <span className={`text-sm ${item.completed ? "line-through text-muted-foreground" : ""}`}>
              {item.title}
            </span>
          </div>
        ))}
        {items.length < 3 && (
          <div className="flex gap-2">
            <Input 
              value={newItem} 
              onChange={(e) => setNewItem(e.target.value)}
              placeholder="Adicionar prioridade..." 
              className="h-8 text-sm"
              onKeyDown={(e) => e.key === 'Enter' && addFocus()}
            />
            <Button size="icon" className="h-8 w-8 shrink-0" onClick={addFocus}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
