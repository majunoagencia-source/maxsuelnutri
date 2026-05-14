import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Wallet, Calculator, Plus, TrendingUp } from "lucide-react";
import { toast } from "sonner";

export function FinancialCalculator() {
  const { user } = useAuth();
  const [finances, setFinances] = useState<any[]>([]);
  const [settings, setSettings] = useState({ personal_tithing_percent: 10, church_tithing_percent: 10 });
  const [newRevenue, setNewRevenue] = useState({ title: "", amount: "" });

  const fetchData = async () => {
    if (!user) return;
    const { data: finData } = await supabase
      .from("agenda_finances")
      .select("*")
      .eq("entry_date", new Date().toISOString().split('T')[0]);
    
    const { data: settsData } = await supabase
      .from("agenda_settings")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    setFinances(finData || []);
    if (settsData) setSettings(settsData);
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const addRevenue = async () => {
    if (!newRevenue.title || !newRevenue.amount) return;
    const { error } = await supabase
      .from("agenda_finances")
      .insert({
        user_id: user?.id,
        title: newRevenue.title,
        amount: parseFloat(newRevenue.amount)
      });
    
    if (error) {
      toast.error("Erro ao registrar faturamento");
    } else {
      setNewRevenue({ title: "", amount: "" });
      fetchData();
      toast.success("Faturamento registrado!");
    }
  };

  const totalRevenue = finances.reduce((acc, curr) => acc + Number(curr.amount), 0);
  const personalTithing = (totalRevenue * settings.personal_tithing_percent) / 100;
  const churchTithing = (totalRevenue * settings.church_tithing_percent) / 100;
  const remaining = totalRevenue - personalTithing - churchTithing;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-none shadow-sm bg-green-50/50 dark:bg-green-950/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2 text-green-600">
              <Wallet className="h-4 w-4" /> Faturamento Hoje
            </CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-3xl font-bold text-green-600">
              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalRevenue)}
            </span>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-blue-50/50 dark:bg-blue-950/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2 text-blue-600">
              <Calculator className="h-4 w-4" /> Calculadora de Dízimo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between items-center p-2 rounded-lg bg-background/50">
              <span className="text-muted-foreground">Pessoal ({settings.personal_tithing_percent}%)</span>
              <span className="font-bold text-blue-600">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(personalTithing)}
              </span>
            </div>
            <div className="flex justify-between items-center p-2 rounded-lg bg-background/50">
              <span className="text-muted-foreground">Igreja ({settings.church_tithing_percent}%)</span>
              <span className="font-bold text-blue-600">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(churchTithing)}
              </span>
            </div>
            <div className="flex justify-between items-center p-2 rounded-lg bg-primary/10 border border-primary/20 font-bold">
              <span>Restante</span>
              <span className="text-primary">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(remaining)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Plus className="h-4 w-4 text-primary" /> Novo Faturamento
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3">
            <div className="flex gap-2">
              <Input 
                placeholder="Ex: Venda Curso" 
                value={newRevenue.title}
                onChange={(e) => setNewRevenue({...newRevenue, title: e.target.value})}
                className="flex-1 h-9 text-sm"
              />
              <Input 
                type="number"
                placeholder="R$ 0,00" 
                value={newRevenue.amount}
                onChange={(e) => setNewRevenue({...newRevenue, amount: e.target.value})}
                className="w-28 h-9 text-sm"
              />
            </div>
            <Button className="w-full h-9" onClick={addRevenue}>
              <TrendingUp className="h-4 w-4 mr-2" /> Registrar Ganhos
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
