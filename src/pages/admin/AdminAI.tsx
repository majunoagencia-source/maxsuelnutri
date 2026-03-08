import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { logAdminAction } from "@/lib/adminLogger";
import { Bot, Send, Loader2, CheckCircle, Copy } from "lucide-react";

interface ParsedFood {
  name: string;
  category: string;
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  fiber_per_100g: number;
  processing_level: string;
  glycemic_impact: string;
  tags: string[];
}

export default function AdminAI() {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState("food");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [parsedFoods, setParsedFoods] = useState<ParsedFood[]>([]);
  const { toast } = useToast();

  const processInput = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setResult("");
    setParsedFoods([]);

    try {
      const { data, error } = await supabase.functions.invoke("admin-ai-assistant", {
        body: { input: input.trim(), mode },
      });

      if (error) throw error;

      if (data?.result) {
        setResult(data.result);
      }
      if (data?.foods && Array.isArray(data.foods)) {
        setParsedFoods(data.foods);
      }
    } catch (e: any) {
      toast({ title: "Erro", description: e.message || "Falha ao processar", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const saveFoods = async () => {
    for (const food of parsedFoods) {
      await supabase.from("foods").insert({
        name: food.name,
        category: food.category || "outros",
        calories_per_100g: food.calories_per_100g || 0,
        protein_per_100g: food.protein_per_100g || 0,
        carbs_per_100g: food.carbs_per_100g || 0,
        fat_per_100g: food.fat_per_100g || 0,
        fiber_per_100g: food.fiber_per_100g || 0,
        processing_level: food.processing_level || "natural",
        glycemic_impact: food.glycemic_impact || "low",
        tags: food.tags || [],
      });
      await logAdminAction("create", "food", undefined, { name: food.name, via: "ai_assistant" });
    }
    toast({ title: `${parsedFoods.length} alimento(s) cadastrado(s)!` });
    setParsedFoods([]);
  };

  const modes = [
    { value: "food", label: "Cadastrar Alimentos" },
    { value: "recipe", label: "Organizar Receita" },
    { value: "description", label: "Gerar Descrição" },
    { value: "duplicate", label: "Detectar Duplicados" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">🤖 Assistente IA</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><Bot className="h-5 w-5 text-primary" /> Assistente Inteligente</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Select value={mode} onValueChange={setMode}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {modes.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
            </SelectContent>
          </Select>

          <Textarea
            placeholder={
              mode === "food"
                ? "Cole aqui os dados nutricionais. Ex:\nArroz branco cozido - 130 kcal, 2.7g proteína, 28g carboidratos, 0.3g gordura, 0.4g fibra por 100g"
                : mode === "recipe"
                  ? "Cole a receita aqui para organizar ingredientes e modo de preparo..."
                  : mode === "description"
                    ? "Descreva o que precisa (receita, aula, desafio) e a IA sugere uma descrição..."
                    : "Cole nomes de alimentos para verificar possíveis duplicados..."
            }
            value={input}
            onChange={e => setInput(e.target.value)}
            rows={6}
          />

          <Button onClick={processInput} disabled={loading || !input.trim()} className="w-full">
            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
            Processar
          </Button>
        </CardContent>
      </Card>

      {/* Result display */}
      {result && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Resultado</CardTitle>
              <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(result)}>
                <Copy className="h-3.5 w-3.5 mr-1" /> Copiar
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <pre className="text-sm whitespace-pre-wrap bg-secondary p-4 rounded-lg">{result}</pre>
          </CardContent>
        </Card>
      )}

      {/* Parsed foods */}
      {parsedFoods.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Alimentos Identificados ({parsedFoods.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {parsedFoods.map((f, i) => (
              <div key={i} className="rounded-lg bg-secondary p-3">
                <p className="font-medium text-sm">{f.name}</p>
                <p className="text-xs text-muted-foreground">
                  {f.calories_per_100g} kcal · P{f.protein_per_100g}g · C{f.carbs_per_100g}g · G{f.fat_per_100g}g · F{f.fiber_per_100g}g /100g
                </p>
                <p className="text-xs text-muted-foreground">{f.category} · {f.processing_level} · IG: {f.glycemic_impact}</p>
                {f.tags?.length > 0 && (
                  <div className="flex gap-1 mt-1">
                    {f.tags.map(t => <span key={t} className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary">{t}</span>)}
                  </div>
                )}
              </div>
            ))}
            <Button onClick={saveFoods} className="w-full">
              <CheckCircle className="h-4 w-4 mr-2" /> Salvar {parsedFoods.length} Alimento(s)
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
