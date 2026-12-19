import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  DollarSign,
  FileSpreadsheet,
  FolderKanban,
  Lock,
  Loader2,
  LockOpen,
  Ticket,
} from 'lucide-react';
import { useProjects } from '../../hooks/useProjects';
import { useTickets } from '../../hooks/useTickets';
import { useTimeEntries } from '../../hooks/useTimeEntries';
import { useMonthlyClosures } from '../../hooks/useMonthlyClosures';
import { useDefaultHourlyRate } from '../../hooks/useSettings';
import { closeMonth, reopenMonth } from '../../db/database';
import { exportExcel } from '../../services/excel.service';
import type { Project } from '../../types/project';
import type { Ticket as TicketType } from '../../types/ticket';
import {
  calculateEntryTotal,
  calculateProjectTotals,
  calculateTicketTotals,
} from '../../utils/calculations';
import { formatHours, formatUsd } from '../../utils/currency';
import { MONTH_NAMES } from '../../utils/dates';
import { collator } from '../../utils/collator';
import { monthlyClosureId } from '../../utils/monthlyClosures';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Field } from '../../components/ui/Field';
import { Select } from '../../components/ui/Select';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ChartsSection } from './Charts';
import { YearlySummary } from './YearlySummary';
import { MonthlyCalendar } from './MonthlyCalendar';
import { TimerStartButton } from '../../components/layout/TimerStartButton';

type DashboardTab = 'tickets' | 'projects' | 'calendar' | 'yearly' | 'charts';

const dashboardTabs: Array<{ id: DashboardTab; label: string }> = [
  { id: 'tickets', label: 'Por ticket' },
  { id: 'projects', label: 'Por proyecto' },
  { id: 'calendar', label: 'Calendario mensual' },
  { id: 'yearly', label: 'Resumen anual' },
  { id: 'charts', label: 'Gráficos' },
];

export default function DashboardPage() {
  const { entries, loading: entriesLoading } = useTimeEntries();
  const { projects, loading: projectsLoading } = useProjects();
  const { tickets, loading: ticketsLoading } = useTickets();
  const { closures, loading: closuresLoading } = useMonthlyClosures();
  const { dailyTargetHours, loading: settingsLoading } = useDefaultHourlyRate();
  const navigate = useNavigate();

  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const [projectId, setProjectId] = useState('');
  const [summaryYear, setSummaryYear] = useState(() => new Date().getFullYear());
  const [activeTab, setActiveTab] = useState<DashboardTab>('tickets');
  const [exportError, setExportError] = useState<string | null>(null);
  const [closureAction, setClosureAction] = useState<'close' | 'reopen' | null>(null);

  const loading = entriesLoading || projectsLoading || ticketsLoading || closuresLoading || settingsLoading;

  const projectMap = useMemo(() => {
    const map = new Map<string, Project>();
    for (const project of projects) map.set(project.id, project);
    return map;
  }, [projects]);

  const ticketMap = useMemo(() => {
    const map = new Map<string, TicketType>();
    for (const ticket of tickets) map.set(ticket.id, ticket);
    return map;
  }, [tickets]);

  const years = useMemo(() => {
    const set = new Set<number>();
    set.add(new Date().getFullYear());
    for (const entry of entries) set.add(Number(entry.date.slice(0, 4)));
    return [...set].sort((a, b) => b - a);
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const yearStr = String(year);
    return entries.filter((entry) => {
      if (entry.date.slice(0, 4) !== yearStr) return false;
      if (month !== 0 && Number(entry.date.slice(5, 7)) !== month) return false;
      if (projectId) {
        const ticket = ticketMap.get(entry.ticketId);
        if (!ticket || ticket.projectId !== projectId) return false;
      }
      return true;
    });
  }, [entries, year, month, projectId, ticketMap]);

  const metrics = useMemo(() => {
    let hours = 0;
    let usd = 0;
    const ticketIds = new Set<string>();
    const projectIds = new Set<string>();
    for (const entry of filteredEntries) {
      hours += entry.hours;
      usd += calculateEntryTotal(entry);
      ticketIds.add(entry.ticketId);
      const ticket = ticketMap.get(entry.ticketId);
      if (ticket) projectIds.add(ticket.projectId);
    }
    return { hours, usd, ticketCount: ticketIds.size, projectCount: projectIds.size };
  }, [filteredEntries, ticketMap]);

  const ticketRows = useMemo(() => {
    const totals = calculateTicketTotals(filteredEntries);
    return [...totals.entries()]
      .map(([ticketId, values]) => {
        const ticket = ticketMap.get(ticketId);
        return ticket
          ? { ticket, hours: values.hours, usd: values.usd }
          : null;
      })
      .filter((row): row is NonNullable<typeof row> => row !== null)
      .sort(
        (a, b) =>
          collator.compare(
            projectMap.get(a.ticket.projectId)?.name ?? '',
            projectMap.get(b.ticket.projectId)?.name ?? '',
          ) || collator.compare(a.ticket.code, b.ticket.code),
      );
  }, [filteredEntries, ticketMap, projectMap]);

  const projectRows = useMemo(() => {
    const totals = calculateProjectTotals(filteredEntries, tickets);
    return [...totals.entries()]
      .map(([projectIdValue, values]) => ({
        project: projectMap.get(projectIdValue),
        hours: values.hours,
        usd: values.usd,
        ticketCount: values.ticketCount,
      }))
      .filter((row): row is typeof row & { project: Project } => row.project != null)
      .sort((a, b) => collator.compare(a.project.name, b.project.name));
  }, [filteredEntries, tickets, projectMap]);

  const calendarEntries = useMemo(
    () => entries.filter((entry) => {
      if (!projectId) return true;
      return ticketMap.get(entry.ticketId)?.projectId === projectId;
    }),
    [entries, projectId, ticketMap],
  );

  const selectedClosure = month === 0
    ? undefined
    : closures.find((closure) => closure.id === monthlyClosureId(year, month));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Cargando dashboard…
      </div>
    );
  }

  const handleExportExcel = async () => {
    setExportError(null);
    try {
      await exportExcel({ entries: filteredEntries, tickets, projects });
    } catch {
      setExportError('No se pudo exportar el Excel.');
    }
  };

  const handleClosureAction = async () => {
    if (month === 0 || !closureAction) return;
    if (closureAction === 'close') {
      await closeMonth(year, month);
    } else {
      await reopenMonth(year, month);
    }
    setClosureAction(null);
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Totales mensuales de tus cargas de horas.
          </p>
        </div>
        <TimerStartButton />
      </div>

      {entries.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-10 w-10" />}
          title="Todavía no hay cargas de horas."
          description="Registrá horas en la pantalla de Cargas y vas a ver los totales acá."
          action={
            <Button variant="secondary" onClick={() => navigate('/cargas')}>
              Ir a Cargas
            </Button>
          }
        />
      ) : (
        <>
          <Card className="p-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Año">
                <Select
                  value={year}
                  onChange={(event) => setYear(Number(event.target.value))}
                >
                  {years.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Mes">
                <Select
                  value={month}
                  onChange={(event) => setMonth(Number(event.target.value))}
                >
                  <option value={0}>Todos</option>
                  {MONTH_NAMES.map((name, index) => (
                    <option key={name} value={index + 1}>
                      {name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Proyecto">
                <Select
                  value={projectId}
                  onChange={(event) => setProjectId(event.target.value)}
                >
                  <option value="">Todos</option>
                  {projects.filter((project) => project.active).map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
              {exportError ? (
                <p className="mr-auto text-sm text-red-600">{exportError}</p>
              ) : null}
              {month !== 0 ? (
                selectedClosure ? (
                  <>
                    <span className="mr-auto inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                      <Lock className="h-4 w-4" />
                      {MONTH_NAMES[month - 1]} {year} cerrado
                    </span>
                    <Button variant="secondary" onClick={() => setClosureAction('reopen')}>
                      <LockOpen className="h-4 w-4" />
                      Reabrir mes
                    </Button>
                  </>
                ) : (
                  <Button variant="secondary" onClick={() => setClosureAction('close')}>
                    <Lock className="h-4 w-4" />
                    Cerrar mes
                  </Button>
                )
              ) : null}
              <Button
                variant="secondary"
                onClick={handleExportExcel}
                disabled={filteredEntries.length === 0}
              >
                <FileSpreadsheet className="h-4 w-4" />
                Exportar Excel
              </Button>
            </div>
          </Card>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="flex items-center gap-4 p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Clock className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Horas trabajadas
                </p>
                <p className="text-xl font-bold text-slate-900">
                  {formatHours(metrics.hours)}
                </p>
              </div>
            </Card>
            <Card className="flex items-center gap-4 p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <DollarSign className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Total USD
                </p>
                <p className="text-xl font-bold text-slate-900">
                  {formatUsd(metrics.usd)}
                </p>
              </div>
            </Card>
            <Card className="flex items-center gap-4 p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <Ticket className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Tickets
                </p>
                <p className="text-xl font-bold text-slate-900">
                  {metrics.ticketCount}
                </p>
              </div>
            </Card>
            <Card className="flex items-center gap-4 p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                <FolderKanban className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Proyectos
                </p>
                <p className="text-xl font-bold text-slate-900">
                  {metrics.projectCount}
                </p>
              </div>
            </Card>
          </div>

          {filteredEntries.length === 0 && activeTab !== 'calendar' ? (
            <div className="mt-6">
              <EmptyState
                icon={<Clock className="h-10 w-10" />}
                title={
                  month === 0
                    ? `No hay registros para el año ${year}.`
                    : `No hay registros para ${MONTH_NAMES[month - 1]} de ${year}.`
                }
                description="Probá de cambiar los filtros."
              />
            </div>
          ) : (
            <>
              <div className="mt-8">
                <div className="flex overflow-x-auto border-b border-slate-200" role="tablist" aria-label="Vistas del dashboard">
                  {dashboardTabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tab.id}
                      aria-controls={`dashboard-panel-${tab.id}`}
                      id={`dashboard-tab-${tab.id}`}
                      onClick={() => setActiveTab(tab.id)}
                      className={`shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${activeTab === tab.id ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-900'}`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {activeTab === 'tickets' ? (
                  <div id="dashboard-panel-tickets" role="tabpanel" aria-labelledby="dashboard-tab-tickets" className="pt-4">
                    <h2 className="mb-4 text-sm font-semibold text-slate-900">Resumen por ticket</h2>
                    <Card className="overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead><tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><th className="px-4 py-3 font-medium">Ticket</th><th className="px-4 py-3 font-medium">Proyecto</th><th className="px-4 py-3 text-right font-medium">Horas</th><th className="px-4 py-3 text-right font-medium">USD</th></tr></thead>
                          <tbody className="divide-y divide-slate-100">
                            {ticketRows.map(({ ticket, hours, usd }) => (
                              <tr key={ticket.id} className="hover:bg-slate-50">
                                <td className="px-4 py-3"><div className="flex items-center gap-2"><Badge tone="neutral">{ticket.code}</Badge><span className="max-w-[260px] truncate text-slate-700" title={ticket.title}>{ticket.title}</span></div></td>
                                <td className="px-4 py-3 text-slate-500">{projectMap.get(ticket.projectId)?.name ?? '—'}</td>
                                <td className="px-4 py-3 text-right font-medium text-slate-900">{formatHours(hours)}</td>
                                <td className="px-4 py-3 text-right font-medium text-slate-900">{formatUsd(usd)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </Card>
                  </div>
                ) : null}

                {activeTab === 'projects' ? (
                  <div id="dashboard-panel-projects" role="tabpanel" aria-labelledby="dashboard-tab-projects" className="pt-4">
                    <h2 className="mb-4 text-sm font-semibold text-slate-900">Resumen por proyecto</h2>
                    <Card className="overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead><tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><th className="px-4 py-3 font-medium">Proyecto</th><th className="px-4 py-3 text-right font-medium">Horas</th><th className="px-4 py-3 text-right font-medium">USD</th><th className="px-4 py-3 text-right font-medium">Tickets</th></tr></thead>
                          <tbody className="divide-y divide-slate-100">
                            {projectRows.map(({ project, hours, usd, ticketCount }) => (
                              <tr key={project.id} className="hover:bg-slate-50">
                                <td className="px-4 py-3 font-medium text-slate-900">{project.name}</td>
                                <td className="px-4 py-3 text-right font-medium text-slate-900">{formatHours(hours)}</td>
                                <td className="px-4 py-3 text-right font-medium text-slate-900">{formatUsd(usd)}</td>
                                <td className="px-4 py-3 text-right text-slate-500">{ticketCount}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </Card>
                  </div>
                ) : null}

                {activeTab === 'yearly' ? (
                  <div id="dashboard-panel-yearly" role="tabpanel" aria-labelledby="dashboard-tab-yearly" className="pt-4">
                    <h2 className="mb-4 text-sm font-semibold text-slate-900">Resumen anual</h2>
                    <YearlySummary entries={entries} year={summaryYear} years={years} onYearChange={setSummaryYear} />
                  </div>
                ) : null}

                {activeTab === 'calendar' ? (
                  <div id="dashboard-panel-calendar" role="tabpanel" aria-labelledby="dashboard-tab-calendar" className="pt-4">
                    <h2 className="mb-1 text-sm font-semibold text-slate-900">Calendario mensual</h2>
                    <p className="mb-4 text-sm text-slate-500">
                      Lunes a viernes se comparan contra la meta diaria. El filtro de proyecto también se aplica aquí.
                    </p>
                    <MonthlyCalendar entries={calendarEntries} dailyTargetHours={dailyTargetHours} />
                  </div>
                ) : null}

                {activeTab === 'charts' ? (
                  <div id="dashboard-panel-charts" role="tabpanel" aria-labelledby="dashboard-tab-charts" className="pt-4">
                    <h2 className="mb-4 text-sm font-semibold text-slate-900">Gráficos</h2>
                    <ChartsSection entries={entries} tickets={tickets} projects={projects} year={summaryYear} />
                  </div>
                ) : null}
              </div>
            </>
          )}
        </>
      )}

      <ConfirmDialog
        open={closureAction !== null}
        title={
          closureAction === 'close'
            ? `¿Cerrar ${MONTH_NAMES[month - 1]} de ${year}?`
            : `¿Reabrir ${MONTH_NAMES[month - 1]} de ${year}?`
        }
        description={
          closureAction === 'close'
            ? 'No podrás crear, editar ni eliminar cargas con fechas de este mes hasta que lo reabras.'
            : 'Las cargas de este mes volverán a poder modificarse.'
        }
        confirmLabel={closureAction === 'close' ? 'Cerrar mes' : 'Reabrir mes'}
        danger={closureAction === 'close'}
        onConfirm={() => void handleClosureAction()}
        onCancel={() => setClosureAction(null)}
      />
    </div>
  );
}
