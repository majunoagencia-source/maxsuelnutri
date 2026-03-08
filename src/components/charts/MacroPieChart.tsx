import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

interface MacroPieChartProps {
  protein: number;
  carbs: number;
  fat: number;
  size?: number;
}

const COLORS = [
  "hsl(var(--destructive))",
  "hsl(var(--wellness-orange))",
  "hsl(var(--wellness-blue))",
];

export function MacroPieChart({ protein, carbs, fat, size = 120 }: MacroPieChartProps) {
  const total = protein + carbs + fat;
  if (total === 0) return null;

  const data = [
    { name: "Proteína", value: protein, pct: Math.round((protein / total) * 100) },
    { name: "Carboidratos", value: carbs, pct: Math.round((carbs / total) * 100) },
    { name: "Gordura", value: fat, pct: Math.round((fat / total) * 100) },
  ];

  return (
    <div className="flex items-center gap-3">
      <div style={{ width: size, height: size }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={size * 0.3}
              outerRadius={size * 0.45}
              paddingAngle={3}
              dataKey="value"
              strokeWidth={0}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="space-y-1.5 text-xs">
        {data.map((d, i) => (
          <div key={d.name} className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[i] }} />
            <span className="text-muted-foreground">{d.name}</span>
            <span className="font-semibold ml-auto">{d.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
