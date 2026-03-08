interface ProgressRingProps {
  value: number;
  max: number;
  label: string;
  unit: string;
  color: string;
  icon?: string;
  size?: number;
}

export function ProgressRing({ value, max, label, unit, color, icon, size = 80 }: ProgressRingProps) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const r = (size - 12) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth="6" />
          <circle
            cx={size/2} cy={size/2} r={r} fill="none"
            stroke={color}
            strokeWidth="6" strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-lg">{icon}</span>
        </div>
      </div>
      <p className="text-xs font-semibold mt-1">{value}{unit}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}
