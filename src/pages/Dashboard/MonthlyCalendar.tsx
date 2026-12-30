import { useMemo } from 'react';
import type { TimeEntry } from '../../types/timeEntry';
import { formatHours } from '../../utils/currency';
import { Card } from '../../components/ui/Card';

const DAY_NAMES = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

function localDateToIso(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function MonthlyCalendar({
  entries,
  dailyTargetHours,
  year,
  month,
}: {
  entries: TimeEntry[];
  dailyTargetHours: number;
  year: number;
  month: number;
}) {
  const today = localDateToIso(new Date());
  const hoursByDate = useMemo(() => {
    const totals = new Map<string, number>();
    for (const entry of entries) totals.set(entry.date, (totals.get(entry.date) ?? 0) + entry.hours);
    return totals;
  }, [entries]);
  const days = useMemo(() => Array.from(
    { length: new Date(year, month, 0).getDate() },
    (_, index) => new Date(year, month - 1, index + 1),
  ), [year, month]);
  const monthHours = days.reduce((total, day) => total + (hoursByDate.get(localDateToIso(day)) ?? 0), 0);
  const offset = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  const fills = ['bg-surface-raised', 'bg-activity/20', 'bg-activity/40', 'bg-activity/65', 'bg-success-subtle text-success ring-1 ring-inset ring-success/50'];

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-ink-muted">{days.length} días · <span className="font-mono text-ink">{formatHours(monthHours)}</span> cargadas</p>
        <p className="text-xs text-ink-muted">Cada cuadro indica las horas de ese día</p>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2" aria-label={`Actividad diaria de ${new Date(year, month - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })}`}>
        {DAY_NAMES.map((name) => <p key={name} className="text-center text-xs font-semibold uppercase tracking-wide text-ink-muted">{name}</p>)}
        {Array.from({ length: offset }, (_, index) => <span key={`spacer-${index}`} aria-hidden="true" />)}
        {days.map((date) => {
          const iso = localDateToIso(date);
          const hours = hoursByDate.get(iso) ?? 0;
          const level = hours === 0 ? 0 : hours < dailyTargetHours * 0.25 ? 1 : hours < dailyTargetHours * 0.6 ? 2 : hours < dailyTargetHours ? 3 : 4;
          const status = hours === 0 ? 'sin actividad' : hours >= dailyTargetHours ? 'meta diaria cumplida' : 'actividad registrada';
          const label = `${date.toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })}: ${formatHours(hours)}, ${status}`;
          return <div key={iso} role="img" aria-label={label} title={label}>
            <Card className={`grid h-full min-h-16 min-w-0 content-between border p-1 text-ink sm:p-2 ${fills[level]} ${iso === today ? '!border-2 !border-focus' : ''}`}>
              <p className="text-xs font-bold sm:text-sm">{date.getDate()}</p>
              <p className="min-w-0 break-words font-mono text-xs font-medium leading-tight">{hours > 0 ? formatHours(hours) : '—'}</p>
            </Card>
          </div>;
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-ink-muted" aria-label="Leyenda de actividad">
        <span>Meta: {formatHours(dailyTargetHours)}</span>
        <span className="inline-flex items-center gap-1"><i className={`size-3 rounded-sm ${fills[0]}`} />Sin actividad</span>
        {[1, 2, 3, 4].map((level) => <span key={level} className="inline-flex items-center gap-1"><i className={`size-3 rounded-sm ${fills[level]}`} />{level === 4 ? 'Meta cumplida' : level === 1 ? 'Baja' : level === 2 ? 'Media' : 'Alta'}</span>)}
      </div>
    </>
  );
}
