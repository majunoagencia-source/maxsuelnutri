/**
 * MET-based calorie calculation for walking/running workouts.
 * MET values sourced from the Compendium of Physical Activities.
 */

export type WorkoutIntensity = 'walk' | 'jog' | 'run';

const MET_VALUES: Record<WorkoutIntensity, number> = {
  walk: 3.5,  // brisk walking ~5.5 km/h
  jog: 7.0,   // jogging ~8 km/h
  run: 10.0,  // running ~10+ km/h
};

export const INTENSITY_LABELS: Record<WorkoutIntensity, string> = {
  walk: '🚶 Caminhada',
  jog: '🏃 Trote',
  run: '🏃‍♂️ Corrida',
};

export const INTENSITY_COLORS: Record<WorkoutIntensity, string> = {
  walk: 'hsl(var(--wellness-green))',
  jog: 'hsl(var(--wellness-orange))',
  run: 'hsl(var(--wellness-pink))',
};

/**
 * Calculate calories burned per second for a given intensity and weight.
 * Formula: Calories/min = MET × weight(kg) × 3.5 / 200
 */
export function caloriesPerSecond(intensity: WorkoutIntensity, weightKg: number): number {
  const met = MET_VALUES[intensity];
  const calPerMin = (met * weightKg * 3.5) / 200;
  return calPerMin / 60;
}

/**
 * Calculate total calories for a block of activity.
 */
export function blockCalories(intensity: WorkoutIntensity, durationSeconds: number, weightKg: number): number {
  return Math.round(caloriesPerSecond(intensity, weightKg) * durationSeconds);
}

export function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${h}h${m.toString().padStart(2, '0')}m${s.toString().padStart(2, '0')}s`;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export function formatDurationShort(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return `${h}h${rm > 0 ? `${rm}m` : ''}`;
}
