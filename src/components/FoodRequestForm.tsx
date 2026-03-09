import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, Loader2, Send, Check } from "lucide-react";

interface AIResult {
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  fiber_per_100g: number;
  category: string;
  processing_level: string;
  glycemic_impact: string;
  canonical_name: string;
}

interface FoodRequestFormProps {
  onRequestSent?: () => void;
}

export function FoodRequestForm({ onRequestSent }: FoodRequestFormProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [foodName, setFoodName] = useState("");
  const [preparation, setPreparation] = useState("");
  const [loading, setLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AIResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const analyzeFood = async () => {
    if (!foodName.trim()) return;
    setLoading(true);
    setAiResult(null);

    try {
      const { data, error } = await supabase.functions.invoke("analyze-food", {
        body: { food_name: foodName.trim(), preparation: preparation.trim() },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setAiResult(data as AIResult);
    } catch (e: any) {
      toast({ title: "Erro na análise", description: e.message || "Tente novamente", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const submitRequest = async () => {
    if (!user || !aiResult) return;
    setSubmitting(true);

    try {
      // Check if user has auto-approve permission
      const { data: profile } = await supabase
        .from("profiles")
        .select("can_add_foods")
        .eq("id", user.id)
        .single();

      const canAutoAdd = profile?.can_add_foods === true;

      if (canAutoAdd) {
        // Auto-add directly to foods table
        const { error } = await supabase.from("foods").insert({
          name: aiResult.canonical_name,
          calories_per_100g: aiResult.calories_per_100g,
          protein_per_100g: aiResult.protein_per_100g,
          carbs_per_100g: aiResult.carbs_per_100g,
          fat_per_100g: aiResult.fat_per_100g,
          fiber_per_100g: aiResult.fiber_per_100g,
          category: aiResult.category,
          processing_level: aiResult.processing_level,
          glycemic_impact: aiResult.glycemic_impact,
        });
        if (error) throw error;
        toast({ title: "✅ Alimento adicionado!", description: `${aiResult.canonical_name} foi cadastrado automaticamente.` });
      } else {
        // Submit as request for admin approval
        const { error } = await supabase.from("food_requests").insert({
          user_id: user.id,
          food_name: aiResult.canonical_name,
          preparation: preparation.trim(),
          ai_calories_per_100g: aiResult.calories_per_100g,
          ai_protein_per_100g: aiResult.protein_per_100g,
          ai_carbs_per_100g: aiResult.carbs_per_100g,
          ai_fat_per_100g: aiResult.fat_per_100g,
          ai_fiber_per_100g: aiResult.fiber_per_100g,
          ai_category: aiResult.category,
          ai_processing_level: aiResult.processing_level,
          ai_glycemic_impact: aiResult.glycemic_impact,
          status: "pending",
        });
        if (error) throw error;
        toast({ title: "📩 Solicitação enviada!", description: "Aguardando aprovação do nutricionista." });
      }

      setFoodName("");
      setPreparation("");
      setAiResult(null);
      onRequestSent?.();
    } catch (e: any) {
      toast({ title: "Erro", description: e.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Solicitar novo alimento
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-2">
          <Input
            placeholder="Ex: mandioca frita, açaí com granola..."
            value={foodName}
            onChange={(e) => setFoodName(e.target.value)}
            className="flex-1"
          />
          <Input
            placeholder="Preparo (opcional)"
            value={preparation}
            onChange={(e) => setPreparation(e.target.value)}
            className="w-32 sm:w-40"
          />
        </div>

        <Button onClick={analyzeFood} disabled={!foodName.trim() || loading} className="w-full gap-2">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? "Analisando com IA..." : "Analisar alimento"}
        </Button>

        {aiResult && (
          <div className="rounded-lg border bg-muted/30 p-3 space-y-3">
            <p className="text-sm font-semibold">{aiResult.canonical_name}</p>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="secondary">{aiResult.calories_per_100g} kcal</Badge>
              <Badge variant="secondary">P: {aiResult.protein_per_100g}g</Badge>
              <Badge variant="secondary">C: {aiResult.carbs_per_100g}g</Badge>
              <Badge variant="secondary">G: {aiResult.fat_per_100g}g</Badge>
              <Badge variant="secondary">F: {aiResult.fiber_per_100g}g</Badge>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className="text-[10px]">{aiResult.category}</Badge>
              <Badge variant="outline" className="text-[10px]">{aiResult.processing_level}</Badge>
              <Badge variant="outline" className="text-[10px]">IG: {aiResult.glycemic_impact}</Badge>
            </div>
            <p className="text-[10px] text-muted-foreground">* Valores estimados pela IA com base na tabela TACO</p>

            <Button onClick={submitRequest} disabled={submitting} className="w-full gap-2" variant="default">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Solicitar cadastro
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
