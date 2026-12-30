import { useMemo } from 'react';
import { BarChart } from '../../components/charts/BarChart';
import type { Project } from '../../types/project';
import type { Ticket } from '../../types/ticket';
import type { TimeEntry } from '../../types/timeEntry';
import {
  calculateMonthlyTotals,
  calculateProjectTotals,
} from '../../utils/calculations';
import { formatHours, formatUsd } from '../../utils/currency';
import { getProjectColor } from '../../utils/ticketPresentation';
import { MONTH_NAMES } from '../../utils/dates';
import { Card } from '../../components/ui/Card';

export function ChartsSection({
  entries,
  tickets,
  projects,
  year,
}: {
  entries: TimeEntry[];
  tickets: Ticket[];
  projects: Project[];
  year: number;
}) {
  const yearEntries = useMemo(
    () => entries.filter((entry) => entry.date.slice(0, 4) === String(year)),
    [entries, year],
  );

  const projectMap = useMemo(() => {
    const map = new Map<string, Project>();
    for (const project of projects) map.set(project.id, project);
    return map;
  }, [projects]);

  const months = useMemo(() => {
    const totals = calculateMonthlyTotals(yearEntries);
    const sortedMonths = [...totals.keys()].sort((a, b) => a - b);
    return sortedMonths.map((month) => {
      const total = totals.get(month);
      return { month, hours: total?.hours ?? 0, usd: total?.usd ?? 0 };
    });
  }, [yearEntries]);

  const projectRows = useMemo(() => {
    const totals = calculateProjectTotals(yearEntries, tickets);
    return [...totals.entries()]
      .map(([projectId, values]) => {
        const project = projectMap.get(projectId);
        return project ? { label: project.name, hours: values.hours, color: getProjectColor(project.id, project.color) } : null;
      })
      .filter(
        (row): row is NonNullable<typeof row> => row !== null,
      )
      .sort((a, b) => b.hours - a.hours);
  }, [yearEntries, tickets, projectMap]);

  if (yearEntries.length === 0) {
    return (
      <p className="text-sm text-ink-muted">Sin datos para el año {year}.</p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="p-5">
        <h3 className="ticky-card-title mb-4">Horas por mes</h3>
        <BarChart
          data={months.map((month) => ({
            label: MONTH_NAMES[month.month - 1],
            value: month.hours,
          }))}
          formatValue={formatHours}
        />
      </Card>
      <Card className="p-5">
        <h3 className="ticky-card-title mb-4">USD por mes</h3>
        <BarChart
          data={months.map((month) => ({
            label: MONTH_NAMES[month.month - 1],
            value: month.usd,
          }))}
          formatValue={formatUsd}
          color="bg-brand"
        />
      </Card>
      <Card className="p-5">
        <h3 className="ticky-card-title mb-4">
          Horas por proyecto
        </h3>
        <BarChart
          data={projectRows.map((row) => ({ label: row.label, value: row.hours, color: row.color }))}
          formatValue={formatHours}
          color="bg-activity"
        />
      </Card>
    </div>
  );
}
