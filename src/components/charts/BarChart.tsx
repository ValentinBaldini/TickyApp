import { cn } from '../../utils/cn';

export function BarChart({
  data,
  formatValue,
  color = 'bg-activity',
}: {
  data: Array<{ label: string; value: number; color?: string }>;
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
            <span className="min-w-0 flex-1 break-words text-ink-muted">{item.label}</span>
            <span className="shrink-0 font-medium text-ink">
              {formatValue(item.value)}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-raised">
            <div
              className={cn('h-full rounded-full transition-all', color)}
              style={{
                width: `${max > 0 ? Math.round((item.value / max) * 100) : 0}%`,
                backgroundColor: item.color,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
