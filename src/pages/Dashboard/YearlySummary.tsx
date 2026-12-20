import { useMemo } from 'react';
import { CalendarRange } from 'lucide-react';
import type { TimeEntry } from '../../types/timeEntry';
import { calculateMonthlyTotals } from '../../utils/calculations';
import { formatHours, formatUsd } from '../../utils/currency';
import { MONTH_NAMES } from '../../utils/dates';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Field } from '../../components/ui/Field';
import { Select } from '../../components/ui/Select';

export function YearlySummary({
  entries,
  year,
  years,
  onYearChange,
}: {
  entries: TimeEntry[];
  year: number;
  years: number[];
  onYearChange: (year: number) => void;
}) {
  const yearEntries = useMemo(
    () => entries.filter((entry) => entry.date.slice(0, 4) === String(year)),
    [entries, year],
  );

  const monthlyTotals = useMemo(() => calculateMonthlyTotals(yearEntries), [yearEntries]);

  const rows = useMemo(() => {
    const sortedMonths = [...monthlyTotals.keys()].sort((a, b) => a - b);
    return sortedMonths.map((month) => {
      const total = monthlyTotals.get(month);
      return { month, hours: total?.hours ?? 0, usd: total?.usd ?? 0 };
    });
  }, [monthlyTotals]);

  const annualHours = rows.reduce((acc, row) => acc + row.hours, 0);
  const annualUsd = rows.reduce((acc, row) => acc + row.usd, 0);

  return (
    <div>
      <Card className="p-4">
        <Field label="Año">
          <Select
            value={year}
            onChange={(event) => onYearChange(Number(event.target.value))}
            className="max-w-xs"
          >
            {years.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
        </Field>
      </Card>

      <div className="mt-4">
        {rows.length === 0 ? (
          <EmptyState
            icon={<CalendarRange className="h-10 w-10" />}
            title={`No hay registros para el año ${year}.`}
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="min-w-0 max-w-full overflow-x-auto" role="region" aria-label="Resumen anual" tabIndex={0}>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-stroke bg-surface-raised text-xs uppercase tracking-wide text-ink-muted">
                    <th scope="col" className="px-4 py-3 font-medium">Mes</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Horas</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">USD</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.month} className="border-b border-stroke hover:bg-surface-raised">
                      <td className="px-4 py-3 font-medium text-ink">
                        {MONTH_NAMES[row.month - 1]}
                      </td>
                      <td className="px-4 py-3 text-right text-ink-muted">
                        {formatHours(row.hours)}
                      </td>
                      <td className="px-4 py-3 text-right text-ink-muted">
                        {formatUsd(row.usd)}
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-stroke bg-surface-raised">
                    <td className="px-4 py-3 text-sm font-semibold text-ink">
                      Total {year}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-semibold text-ink">
                      {formatHours(annualHours)}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-semibold text-ink">
                      {formatUsd(annualUsd)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
