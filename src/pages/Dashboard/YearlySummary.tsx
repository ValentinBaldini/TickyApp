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
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../components/ui/Table';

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
            title={`No hay cargas para el año ${year}.`}
          />
        ) : (
          <Card className="overflow-hidden">
            <Table label="Resumen anual">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Mes</TableHeaderCell>
                    <TableHeaderCell className="text-right">Horas</TableHeaderCell>
                    <TableHeaderCell className="text-right">USD</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.month}>
                      <TableCell className="font-medium">
                        {MONTH_NAMES[row.month - 1]}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-ink-muted">
                        {formatHours(row.hours)}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-ink-muted">
                        {formatUsd(row.usd)}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="border-t-2 border-stroke bg-surface-raised">
                    <TableCell className="font-semibold">
                      Total {year}
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold tabular-nums">
                      {formatHours(annualHours)}
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold tabular-nums">
                      {formatUsd(annualUsd)}
                    </TableCell>
                  </TableRow>
                </TableBody>
            </Table>
          </Card>
        )}
      </div>
    </div>
  );
}
