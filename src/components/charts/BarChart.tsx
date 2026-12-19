import { cn } from '../../utils/cn';

export function BarChart({
  data,
  formatValue,
  color = 'bg-indigo-500',
}: {
  data: Array<{ label: string; value: number }>;
  formatValue: (value: number) => string;
  color?: string;
}) {
  const max = data.reduce((acc, item) => Math.max(acc, item.value), 0);
  if (data.length === 0) return null;
  return (
    <div className="space-y-3">
      {data.map((item) => (
        <div key={item.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-slate-600">{item.label}</span>
            <span className="shrink-0 font-medium text-slate-900">
              {formatValue(item.value)}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={cn('h-full rounded-full transition-all', color)}
              style={{
                width: `${max > 0 ? Math.round((item.value / max) * 100) : 0}%`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}