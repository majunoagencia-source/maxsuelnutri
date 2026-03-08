interface CalorieGaugeProps {
  consumed: number;
  goal: number;
  burned?: number;
}

export function CalorieGauge({ consumed, goal, burned = 0 }: CalorieGaugeProps) {
  const remaining = Math.max(0, goal - consumed);
  const pct = goal > 0 ? Math.min(100, (consumed / goal) * 100) : 0;
  const isOver = consumed > goal;

  const circumference = 2 * Math.PI * 45;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-[130px] h-[130px]">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="45" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
          <circle
            cx="50" cy="50" r="45" fill="none"
            stroke={isOver ? "hsl(var(--destructive))" : "hsl(var(--primary))"}
            strokeWidth="8" strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold">{consumed}</span>
          <span className="text-[10px] text-muted-foreground">de {goal} kcal</span>
        </div>
      </div>
      <div className="flex gap-4 mt-2 text-xs">
        <div className="text-center">
          <p className="font-semibold text-primary">{remaining}</p>
          <p className="text-muted-foreground">restante</p>
        </div>
        {burned > 0 && (
          <div className="text-center">
            <p className="font-semibold text-wellness-green">{burned}</p>
            <p className="text-muted-foreground">queimadas</p>
          </div>
        )}
      </div>
    </div>
  );
}
