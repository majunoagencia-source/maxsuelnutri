import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell } from "recharts";

interface MacroBarChartProps {
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  calories: number;
}

const COLORS: Record<string, string> = {
  Prot: "hsl(var(--destructive))",
  Carb: "hsl(var(--wellness-orange))",
  Gord: "hsl(var(--wellness-blue))",
  Fib: "hsl(var(--primary))",
};

export function MacroBarChart({ protein, carbs, fat, fiber }: MacroBarChartProps) {
  const data = [
    { name: "Prot", value: Math.round(protein * 10) / 10 },
    { name: "Carb", value: Math.round(carbs * 10) / 10 },
    { name: "Gord", value: Math.round(fat * 10) / 10 },
    { name: "Fib", value: Math.round(fiber * 10) / 10 },
  ];

  if (data.every(d => d.value === 0)) return null;

  return (
    <div className="w-full h-[100px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barSize={28}>
          <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis hide />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} label={{ position: "top", fontSize: 10, fontWeight: 600, formatter: (v: number) => v % 1 === 0 ? v : v.toFixed(1) }}>
            {data.map((d) => (
              <Cell key={d.name} fill={COLORS[d.name]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
