import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarDays, Plus, Target, Focus, Wallet, Calculator, Info } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Agenda() {
  const [view, setView] = useState("day");

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary">Minha Agenda</h1>
          <p className="text-sm text-muted-foreground">Organize seu dia e evite a procrastinação.</p>
        </div>
        <Button size="sm" className="rounded-full shadow-elegant">
          <Plus className="h-4 w-4 mr-1" /> Novo
        </Button>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4 bg-secondary/50 p-1">
          <TabsTrigger value="overview">Resumo</TabsTrigger>
          <TabsTrigger value="calendar">Agenda</TabsTrigger>
          <TabsTrigger value="goals">Metas</TabsTrigger>
          <TabsTrigger value="finance">Finanças</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-none shadow-sm bg-gradient-to-br from-primary/10 to-transparent">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2 text-primary">
                  <Focus className="h-4 w-4" /> Foco do Dia
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center gap-2 text-sm p-2 rounded-lg bg-background/50 border border-primary/10">
                  <span className="w-5 h-5 flex items-center justify-center rounded-full bg-primary/20 text-primary text-[10px] font-bold">1</span>
                  Definir prioridades principais
                </div>
                <div className="flex items-center gap-2 text-sm p-2 rounded-lg bg-background/50 border border-primary/10">
                  <span className="w-5 h-5 flex items-center justify-center rounded-full bg-primary/20 text-primary text-[10px] font-bold">2</span>
                  Registrar faturamento
                </div>
                <div className="flex items-center gap-2 text-sm p-2 rounded-lg bg-background/50 border border-primary/10">
                  <span className="w-5 h-5 flex items-center justify-center rounded-full bg-primary/20 text-primary text-[10px] font-bold">3</span>
                  Planejar amanhã
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Info className="h-4 w-4 text-blue-500" /> Resumo do Dia
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Tarefas concluídas</span>
                  <span className="font-bold">0</span>
                </div>
                <div className="flex justify-between">
                  <span>Metas alcançadas</span>
                  <span className="font-bold">0</span>
                </div>
                <div className="flex justify-between">
                  <span>Faturamento total</span>
                  <span className="font-bold text-green-600">R$ 0,00</span>
                </div>
                <div className="mt-2 pt-2 border-t">
                  <p className="text-xs text-muted-foreground italic">Próxima tarefa: Nenhuma</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="calendar" className="mt-4">
          <Card className="border-none shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-bold">Agenda</CardTitle>
              <div className="flex gap-1">
                <Button variant="outline" size="xs" onClick={() => setView("day")} className={view === "day" ? "bg-secondary" : ""}>Dia</Button>
                <Button variant="outline" size="xs" onClick={() => setView("week")} className={view === "week" ? "bg-secondary" : ""}>Semana</Button>
                <Button variant="outline" size="xs" onClick={() => setView("month")} className={view === "month" ? "bg-secondary" : ""}>Mês</Button>
              </div>
            </CardHeader>
            <CardContent className="h-[400px] flex items-center justify-center text-muted-foreground italic">
              Seletor de calendário e lista de eventos em breve...
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="goals" className="mt-4">
          <Card className="border-none shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Target className="h-5 w-5 text-orange-500" /> Minhas Metas
              </CardTitle>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary">
                <Plus className="h-5 w-5" />
              </Button>
            </CardHeader>
            <CardContent className="text-center py-10">
              <p className="text-muted-foreground text-sm">Nenhuma meta ativa. Que tal criar uma agora?</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="finance" className="mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-none shadow-sm bg-green-50/50 dark:bg-green-950/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2 text-green-600">
                  <Wallet className="h-4 w-4" /> Faturamento Hoje
                </CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-2xl font-bold text-green-600">R$ 0,00</span>
                <p className="text-[10px] text-muted-foreground mt-1">Total acumulado hoje</p>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm bg-blue-50/50 dark:bg-blue-950/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2 text-blue-600">
                  <Calculator className="h-4 w-4" /> Calculadora de Dízimo
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Dízimo Pessoal (10%)</span>
                  <span className="font-semibold">R$ 0,00</span>
                </div>
                <div className="flex justify-between">
                  <span>Dízimo Igreja (10%)</span>
                  <span className="font-semibold">R$ 0,00</span>
                </div>
                <div className="flex justify-between border-t mt-1 pt-1 font-bold">
                  <span>Restante</span>
                  <span>R$ 0,00</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
