import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { input, mode } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const systemPrompts: Record<string, string> = {
      food: `Você é um nutricionista especialista. O administrador vai enviar textos com informações nutricionais de alimentos. Extraia e retorne um JSON com a chave "foods" contendo um array de objetos com: name, category (cereais/proteínas/frutas/legumes/verduras/laticínios/gorduras/bebidas/doces/industrializados/outros), calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fiber_per_100g, processing_level (natural/minimamente_processado/processado/ultraprocessado), glycemic_impact (low/medium/high), tags (array de strings). Se não tiver algum valor, estime com base em seu conhecimento. Responda APENAS com o JSON válido.`,
      recipe: `Você é um chef nutricionista. O administrador vai enviar uma receita. Analise e retorne APENAS um JSON válido (sem markdown, sem backticks) com a seguinte estrutura:
{
  "recipe": {
    "title": "Nome da receita",
    "description": "Descrição curta e atraente (2 linhas)",
    "servings": 4,
    "prep_time_minutes": 30,
    "calories_per_serving": 250,
    "protein_per_serving": 15,
    "carbs_per_serving": 30,
    "fat_per_serving": 8,
    "category": "geral",
    "goal": "geral"
  },
  "ingredients": [
    {"name": "ingrediente", "quantity": 100, "unit": "g"}
  ],
  "steps": [
    {"instruction": "Passo detalhado"}
  ]
}
Estime valores nutricionais se não fornecidos. category pode ser: geral, low_carb, vegana, fitness, sobremesa, sopa, salada. goal pode ser: geral, lose_weight, gain_muscle, maintain. Responda APENAS com o JSON.`,
      description: `Você é um redator especializado em saúde e bem-estar. Gere descrições atraentes e concisas para o conteúdo solicitado (receita, aula, desafio). Mantenha tom motivacional e informativo.`,
      duplicate: `Você é um assistente de dados. Analise a lista de nomes de alimentos e identifique possíveis duplicados, variações de escrita ou itens muito similares. Liste os grupos suspeitos.`,
    };

    const systemPrompt = systemPrompts[mode] || systemPrompts.food;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: input },
        ],
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit excedido. Tente novamente em alguns segundos." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "Créditos insuficientes. Adicione créditos ao workspace." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", status, t);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    // Try to parse as JSON for food mode
    if (mode === "food") {
      try {
        const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, content];
        const parsed = JSON.parse(jsonMatch[1]!.trim());
        return new Response(JSON.stringify({ foods: parsed.foods || parsed, result: content }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch {
        return new Response(JSON.stringify({ result: content }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // Try to parse as JSON for recipe mode
    if (mode === "recipe") {
      try {
        const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, content];
        const parsed = JSON.parse(jsonMatch[1]!.trim());
        return new Response(JSON.stringify({ parsedRecipe: parsed, result: content }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch {
        return new Response(JSON.stringify({ result: content }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    return new Response(JSON.stringify({ result: content }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
