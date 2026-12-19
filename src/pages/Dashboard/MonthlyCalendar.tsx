import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { TimeEntry } from '../../types/timeEntry';
import { formatHours } from '../../utils/currency';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

const DAY_NAMES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function localDateToIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function mondayOf(date: Date): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
  return result;
}

function addDays(date: Date, amount: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

function addMonths(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

export function MonthlyCalendar({
  entries,
  dailyTargetHours,
}: {
  entries: TimeEntry[];
  dailyTargetHours: number;
}) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const today = localDateToIso(new Date());

  const hoursByDate = useMemo(() => {
    const totals = new Map<string, number>();
    for (const entry of entries) {
      totals.set(entry.date, (totals.get(entry.date) ?? 0) + entry.hours);
    }
    return totals;
  }, [entries]);

  const calendarDays = useMemo(() => {
    const firstDay = mondayOf(month);
    const lastOfMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    const lastDay = addDays(lastOfMonth, 6 - ((lastOfMonth.getDay() + 6) % 7));
    const days: Date[] = [];
    for (let day = firstDay; day <= lastDay; day = addDays(day, 1)) days.push(day);
    return days;
  }, [month]);

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <Button variant="secondary" size="sm" onClick={() => setMonth((value) => addMonths(value, -1))}>
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Mes anterior</span>
        </Button>
        <p className="text-center text-base font-semibold capitalize text-slate-800">
          {month.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })}
        </p>
        <Button variant="secondary" size="sm" onClick={() => setMonth((value) => addMonths(value, 1))}>
          <span className="hidden sm:inline">Mes siguiente</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {DAY_NAMES.map((name) => (
          <p key={name} className="px-1 text-center text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
            {name}
          </p>
        ))}
        {calendarDays.map((date) => {
          const iso = localDateToIso(date);
          const belongsToMonth = date.getMonth() === month.getMonth();
          const weekday = (date.getDay() + 6) % 7;
          const isWorkday = weekday < 5;
          const hours = hoursByDate.get(iso) ?? 0;
          const status = !isWorkday
            ? 'weekend'
            : hours === 0
              ? 'missing'
              : hours < dailyTargetHours
                ? 'partial'
                : 'complete';
          const tone = {
            weekend: 'border-slate-200 !bg-slate-50 text-slate-400',
            missing: 'border-red-200 !bg-red-50 text-red-700',
            partial: 'border-amber-200 !bg-amber-50 text-amber-800',
            complete: 'border-emerald-200 !bg-emerald-50 text-emerald-800',
          }[status];
          return (
            <Card
              key={iso}
              className={`min-h-20 border p-1.5 sm:min-h-24 sm:p-2 ${tone} ${
                belongsToMonth ? '' : 'opacity-35'
              } ${iso === today ? '!border-2 !border-blue-600 ring-2 ring-blue-200' : ''}`}
            >
              <p className="text-xs font-bold sm:text-sm">{date.getDate()}</p>
              {isWorkday ? (
                <p className="mt-2 text-[10px] font-semibold sm:mt-4 sm:text-xs">{formatHours(hours)}</p>
              ) : null}
              {isWorkday ? (
                <p className="hidden text-[10px] sm:mt-1 sm:block">
                  {hours === 0 ? 'Sin cargas' : hours < dailyTargetHours ? 'Incompleto' : 'Completo'}
                </p>
              ) : null}
            </Card>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600">
        <span>Meta diaria: {formatHours(dailyTargetHours)}</span>
        <span className="text-emerald-700">Verde: completo</span>
        <span className="text-amber-700">Ámbar: incompleto</span>
        <span className="text-red-700">Rojo: sin cargas</span>
      </div>
    </>
  );
}
