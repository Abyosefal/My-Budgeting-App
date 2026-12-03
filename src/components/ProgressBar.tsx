import { progressColor } from '@/lib/calc';

export default function ProgressBar({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(percent, 100));
  const color = progressColor(percent);
  return (
    <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-[#1E293B] overflow-hidden">
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${clamped}%`, backgroundColor: color }}
      />
    </div>
  );
}
