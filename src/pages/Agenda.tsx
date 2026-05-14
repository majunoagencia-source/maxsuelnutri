import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DailyFocus } from "@/components/DailyFocus";
import { DailySummary } from "@/components/DailySummaryAgenda";
import { FinancialCalculator } from "@/components/FinancialCalculator";
import { GoalsList } from "@/components/GoalsList";
import { CalendarView } from "@/components/CalendarView";

export default function Agenda() {
  const [activeTab, setActiveTab] = useState("overview");

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary">Minha Agenda</h1>
          <p className="text-sm text-muted-foreground">Produtividade e controle total do seu dia.</p>
        </div>
      </div>

      <Tabs defaultValue="overview" onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 bg-secondary/50 p-1 rounded-xl">
          <TabsTrigger value="overview" className="rounded-lg data-[state=active]:shadow-sm">Resumo</TabsTrigger>
          <TabsTrigger value="calendar" className="rounded-lg data-[state=active]:shadow-sm">Agenda</TabsTrigger>
          <TabsTrigger value="goals" className="rounded-lg data-[state=active]:shadow-sm">Metas</TabsTrigger>
          <TabsTrigger value="finance" className="rounded-lg data-[state=active]:shadow-sm">Ganhos</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 space-y-4 animate-in slide-in-from-bottom-2 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <DailyFocus />
            <DailySummary />
          </div>
          
          <div className="pt-2">
            <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3 px-1">Seu Faturamento</h3>
            <FinancialCalculator />
          </div>
        </TabsContent>

        <TabsContent value="calendar" className="mt-4 animate-in slide-in-from-bottom-2 duration-300">
          <CalendarView />
        </TabsContent>

        <TabsContent value="goals" className="mt-4 animate-in slide-in-from-bottom-2 duration-300">
          <GoalsList />
        </TabsContent>

        <TabsContent value="finance" className="mt-4 animate-in slide-in-from-bottom-2 duration-300">
          <FinancialCalculator />
        </TabsContent>
      </Tabs>
    </div>
  );
}
