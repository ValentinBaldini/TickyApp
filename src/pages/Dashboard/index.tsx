import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Clock,
  DollarSign,
  FileSpreadsheet,
  FolderKanban,
  Lock,
  LockOpen,
  Ticket,
} from "lucide-react";
import { useProjects } from "../../hooks/useProjects";
import { useTickets } from "../../hooks/useTickets";
import { useTimeEntries } from "../../hooks/useTimeEntries";
import { useMonthlyClosures } from "../../hooks/useMonthlyClosures";
import { useDefaultHourlyRate } from "../../hooks/useSettings";
import { useGlobalTimer } from "../../hooks/useGlobalTimer";
import { closeMonth, reopenMonth } from "../../db/database";
import { exportExcel } from "../../services/excel.service";
import type { Project } from "../../types/project";
import type { Ticket as TicketType } from "../../types/ticket";
import {
  calculateEntryTotal,
  calculateProjectTotals,
  calculateTicketTotals,
} from "../../utils/calculations";
import { formatHours, formatUsd } from "../../utils/currency";
import { formatTimerDuration } from "../../utils/timerDisplay";
import { MONTH_NAMES, todayISO } from "../../utils/dates";
import { collator } from "../../utils/collator";
import { monthlyClosureId } from "../../utils/monthlyClosures";
import {
  getDefaultDashboardPeriod,
  sumHoursForDate,
} from "../../utils/dashboardPeriod";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { Select } from "../../components/ui/Select";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "../../components/ui/Table";
import { BarChart } from "../../components/charts/BarChart";
import { ChartsSection } from "./Charts";
import { YearlySummary } from "./YearlySummary";
import { MonthlyCalendar } from "./MonthlyCalendar";
import { TimerStartButton } from "../../components/layout/TimerStartButton";

type DashboardTab = "tickets" | "projects" | "yearly" | "charts";
const dashboardTabs: Array<{ id: DashboardTab; label: string }> = [
  { id: "tickets", label: "Por ticket" },
  { id: "projects", label: "Por proyecto" },
  { id: "yearly", label: "Resumen anual" },
  { id: "charts", label: "Más gráficos" },
];

export default function DashboardPage() {
  const {
    entries,
    loading: entriesLoading,
    error: entriesError,
  } = useTimeEntries();
  const {
    projects,
    loading: projectsLoading,
    error: projectsError,
  } = useProjects();
  const {
    tickets,
    loading: ticketsLoading,
    error: ticketsError,
  } = useTickets();
  const {
    closures,
    loading: closuresLoading,
    error: closuresError,
  } = useMonthlyClosures();
  const {
    dailyTargetHours,
    loading: settingsLoading,
    error: settingsError,
  } = useDefaultHourlyRate();
  const { state: timerState } = useGlobalTimer();
  const navigate = useNavigate();
  const today = todayISO();
  const [selection, setSelection] = useState<{
    year: number;
    month: number;
  } | null>(null);
  const [projectId, setProjectId] = useState("");
  const [summaryYear, setSummaryYear] = useState(() =>
    new Date().getFullYear(),
  );
  const [activeTab, setActiveTab] = useState<DashboardTab>("tickets");
  const [exportError, setExportError] = useState<string | null>(null);
  const [closureError, setClosureError] = useState<string | null>(null);
  const [closureAction, setClosureAction] = useState<"close" | "reopen" | null>(
    null,
  );
  const loading =
    entriesLoading ||
    projectsLoading ||
    ticketsLoading ||
    closuresLoading ||
    settingsLoading;
  const dataErrors = [
    entriesError,
    projectsError,
    ticketsError,
    closuresError,
    settingsError,
  ].filter(Boolean);

  const defaultPeriod = getDefaultDashboardPeriod(
    entries.map((entry) => entry.date),
  );
  const year = selection?.year ?? defaultPeriod.year;
  const month = selection?.month ?? defaultPeriod.month;

  const projectMap = useMemo(
    () =>
      new Map<string, Project>(
        projects.map((project) => [project.id, project]),
      ),
    [projects],
  );
  const ticketMap = useMemo(
    () =>
      new Map<string, TicketType>(tickets.map((ticket) => [ticket.id, ticket])),
    [tickets],
  );
  const years = useMemo(
    () =>
      [
        ...new Set([
          new Date().getFullYear(),
          ...entries.map((entry) => Number(entry.date.slice(0, 4))),
        ]),
      ].sort((a, b) => b - a),
    [entries],
  );
  const filteredEntries = useMemo(
    () =>
      entries.filter((entry) => {
        if (entry.date.slice(0, 4) !== String(year)) return false;
        if (month !== 0 && Number(entry.date.slice(5, 7)) !== month)
          return false;
        if (projectId && ticketMap.get(entry.ticketId)?.projectId !== projectId)
          return false;
        return true;
      }),
    [entries, year, month, projectId, ticketMap],
  );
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
    return {
      hours,
      usd,
      ticketCount: ticketIds.size,
      projectCount: projectIds.size,
    };
  }, [filteredEntries, ticketMap]);
  const todayHours = useMemo(
    () => sumHoursForDate(entries, today),
    [entries, today],
  );
  const todayPercent =
    dailyTargetHours > 0
      ? Math.min(100, (todayHours / dailyTargetHours) * 100)
      : 0;
  const ticketRows = useMemo(
    () =>
      [...calculateTicketTotals(filteredEntries).entries()]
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
              projectMap.get(a.ticket.projectId)?.name ?? "",
              projectMap.get(b.ticket.projectId)?.name ?? "",
            ) || collator.compare(a.ticket.code, b.ticket.code),
        ),
    [filteredEntries, ticketMap, projectMap],
  );
  const projectRows = useMemo(
    () =>
      [...calculateProjectTotals(filteredEntries, tickets).entries()]
        .map(([id, values]) => ({
          project: projectMap.get(id),
          hours: values.hours,
          usd: values.usd,
          ticketCount: values.ticketCount,
        }))
        .filter(
          (row): row is typeof row & { project: Project } =>
            row.project != null,
        )
        .sort((a, b) => collator.compare(a.project.name, b.project.name)),
    [filteredEntries, tickets, projectMap],
  );
  const calendarEntries = useMemo(
    () =>
      entries.filter(
        (entry) =>
          !projectId || ticketMap.get(entry.ticketId)?.projectId === projectId,
      ),
    [entries, projectId, ticketMap],
  );
  const calendarMonth =
    month === 0
      ? Number(
          calendarEntries
            .find((entry) => entry.date.startsWith(`${year}-`))
            ?.date.slice(5, 7) ?? new Date().getMonth() + 1,
        )
      : month;
  const selectedClosure =
    month === 0
      ? undefined
      : closures.find(
          (closure) => closure.id === monthlyClosureId(year, month),
        );
  const todayMessage =
    todayHours === 0
      ? "Todavía no hay horas cargadas hoy."
      : todayHours >= dailyTargetHours
        ? "Meta diaria cumplida."
        : `Te faltan ${formatHours(dailyTargetHours - todayHours)} para llegar a tu meta.`;
  const handleExportExcel = async () => {
    setExportError(null);
    try {
      await exportExcel({ entries: filteredEntries, tickets, projects });
    } catch {
      setExportError("No se pudo exportar el Excel.");
    }
  };
  const handleClosureAction = async () => {
    if (month === 0 || !closureAction) return;
    setClosureError(null);
    try {
      if (closureAction === "close") await closeMonth(year, month);
      else await reopenMonth(year, month);
      setClosureAction(null);
    } catch {
      setClosureError(
        "No se pudo actualizar el cierre mensual. Intentá de nuevo.",
      );
    }
  };

  if (loading)
    return (
      <div
        className="flex items-center justify-center py-24 text-ink-muted"
        role="status"
      >
        Cargando tu día…
      </div>
    );

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="ticky-page-title">Hoy</h1>
          <p className="mt-1 text-sm font-semibold text-activity-ink">
            {new Date(`${today}T12:00:00`).toLocaleDateString("es-AR", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Tu tiempo, claro y a mano.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => navigate("/tickets")}>
            <Ticket className="size-4" />
            Tickets
          </Button>
          <Button variant="secondary" onClick={() => navigate("/proyectos")}>
            <FolderKanban className="size-4" />
            Proyectos
          </Button>
        </div>
      </header>

      {dataErrors.length > 0 && (
        <div
          className="rounded-panel border-outline border-danger bg-danger-subtle px-4 py-3 text-sm text-danger"
          role="alert"
        >
          Hay datos que no se pudieron cargar. {dataErrors.join(" ")}
        </div>
      )}

      <Card className="overflow-hidden border-brand/50 bg-surface-raised p-5 shadow-raised sm:p-7">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="grid size-10 place-items-center rounded-control bg-brand text-brand-contrast"
                aria-hidden="true"
              >
                <Clock className="size-5" />
              </span>
              <p className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
                Tu jornada
              </p>
            </div>
            {timerState.status === "active" ? (
              <div className="mt-4">
                <p className="font-mono text-4xl font-bold tabular-nums tracking-tight text-activity-ink sm:text-5xl">
                  {formatTimerDuration(timerState.durationMs)}
                </p>
                <p className="mt-2 text-sm text-ink-muted">
                  <span className="font-semibold text-ink">
                    {timerState.ticketCode}
                  </span>
                  {timerState.ticketTitle ? ` · ${timerState.ticketTitle}` : ""}{" "}
                  · {timerState.projectName} ·{" "}
                  {timerState.session.status === "running"
                    ? "En marcha"
                    : "En pausa"}
                </p>
              </div>
            ) : (
              <div className="mt-4">
                <h2 className="ticky-section-title">
                  {todayHours === 0
                    ? "Empezá cuando quieras"
                    : "Seguimos con tu día"}
                </h2>
                <div className="mt-3">
                  <TimerStartButton />
                </div>
              </div>
            )}
          </div>
          <div className="rounded-panel border-outline border-stroke bg-surface p-4 sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-ink-muted">
                  Progreso de hoy
                </p>
                <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-ink">
                  {formatHours(todayHours)}{" "}
                  <span className="text-base font-medium text-ink-muted">
                    / {formatHours(dailyTargetHours)}
                  </span>
                </p>
              </div>
              <Badge
                tone={todayHours >= dailyTargetHours ? "success" : "timer"}
              >
                {todayHours >= dailyTargetHours
                  ? "Meta cumplida"
                  : "Meta diaria"}
              </Badge>
            </div>
            <progress
              className="mt-4 h-3 w-full overflow-hidden rounded-full accent-activity"
              value={todayPercent}
              max="100"
              aria-label={`Progreso diario: ${formatHours(todayHours)} de ${formatHours(dailyTargetHours)}`}
            />
            <p className="mt-2 text-sm font-medium text-ink" role="status">
              {todayMessage}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Podés cambiar la meta en Configuración.
            </p>
          </div>
        </div>
        {timerState.status === "error" && (
          <p
            className="mt-4 rounded-control border-outline border-danger bg-danger-subtle px-3 py-2 text-sm text-danger"
            role="alert"
          >
            {timerState.message}
          </p>
        )}
      </Card>

      <section aria-labelledby="month-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-activity-ink">Actividad</p>
            <h2 id="month-heading" className="ticky-section-title">
              Tu mes
            </h2>
          </div>
          <div className="grid w-full grid-cols-2 gap-3 sm:w-auto sm:grid-cols-3">
            <Field label="Año">
              <Select
                value={year}
                onChange={(event) =>
                  setSelection({ year: Number(event.target.value), month })
                }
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
                onChange={(event) =>
                  setSelection({ year, month: Number(event.target.value) })
                }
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
                {projects
                  .filter((project) => project.active)
                  .map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
              </Select>
            </Field>
          </div>
        </div>

        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stroke p-4 sm:p-5">
            <div>
              <h3 className="ticky-card-title">Gestión del período</h3>
              <p className="text-sm text-ink-muted">Cierres y exportación</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {month !== 0 &&
                (selectedClosure ? (
                  <>
                    <Badge tone="success">
                      <Lock className="mr-1 size-3.5" />
                      {MONTH_NAMES[month - 1]} {year} cerrado
                    </Badge>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setClosureAction("reopen")}
                    >
                      <LockOpen className="size-4" />
                      Reabrir
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setClosureAction("close")}
                  >
                    <Lock className="size-4" />
                    Cerrar mes
                  </Button>
                ))}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void handleExportExcel()}
                disabled={filteredEntries.length === 0}
              >
                <FileSpreadsheet className="size-4" />
                Exportar Excel
              </Button>
            </div>
          </div>
          {(exportError || closureError) && (
            <p className="px-4 pt-3 text-sm text-danger" role="alert">
              {exportError ?? closureError}
            </p>
          )}
        </Card>

        {filteredEntries.length === 0 && (
          <p
            className="rounded-control border-outline border-stroke bg-surface px-4 py-3 text-sm text-ink-muted"
            role="status"
          >
            {entries.length === 0
              ? "Todavía no hay cargas. Iniciá el timer o registrá horas desde Cargas."
              : month === 0
                ? `No hay cargas para ${year} con estos filtros.`
                : `No hay cargas para ${MONTH_NAMES[month - 1]} de ${year} con estos filtros.`}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            {
              label: "Horas cargadas",
              value: formatHours(metrics.hours),
              icon: Clock,
            },
            {
              label: "Total USD",
              value: formatUsd(metrics.usd),
              icon: DollarSign,
            },
            {
              label: "Tickets",
              value: String(metrics.ticketCount),
              icon: Ticket,
            },
            {
              label: "Proyectos",
              value: String(metrics.projectCount),
              icon: FolderKanban,
            },
          ].map(({ label, value, icon: Icon }) => (
            <Card key={label} className="p-4">
              <div className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-control bg-activity-subtle text-activity-ink">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="break-words text-xs font-medium text-ink-muted">
                    {label}
                  </p>
                  <p className="mt-1 break-words font-mono text-lg font-bold tabular-nums text-ink">
                    {value}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <div className="grid min-w-0 gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="min-w-0 p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="ticky-card-title">Días trabajados</h3>
                <p className="text-sm text-ink-muted">
                  {month === 0
                    ? "Mes con actividad más reciente del año"
                    : `${MONTH_NAMES[calendarMonth - 1]} ${year}`}{" "}
                  · intensidad según horas cargadas
                </p>
              </div>
            </div>
            <MonthlyCalendar
              entries={calendarEntries}
              dailyTargetHours={dailyTargetHours}
              year={year}
              month={calendarMonth}
            />
          </Card>
          <Card className="min-w-0 p-4 sm:p-5">
            <h3 className="ticky-card-title">Horas por proyecto</h3>
            <p className="mb-4 text-sm text-ink-muted">
              Distribución según los filtros elegidos
            </p>
            {projectRows.length ? (
              <BarChart
                data={projectRows.map((row) => ({
                  label: row.project.name,
                  value: row.hours,
                }))}
                formatValue={formatHours}
                color="bg-activity"
              />
            ) : (
              <p className="text-sm text-ink-muted">
                Sin horas por proyecto para este período.
              </p>
            )}
          </Card>
        </div>
      </section>

      <section className="space-y-4" aria-labelledby="breakdown-heading">
        <h2 id="breakdown-heading" className="sr-only">
          Desglose de actividad
        </h2>
        <div
          className="flex gap-2 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Desglose"
        >
          <div className="flex gap-2">
            {dashboardTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls={`dashboard-panel-${tab.id}`}
                id={`dashboard-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 rounded-control border-outline px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus ${activeTab === tab.id ? "border-brand bg-brand text-brand-contrast" : "border-stroke bg-surface text-ink-muted hover:bg-surface-raised hover:text-ink"}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        {activeTab === "tickets" && (
          <div
            id="dashboard-panel-tickets"
            role="tabpanel"
            aria-labelledby="dashboard-tab-tickets"
          >
            <Card className="min-w-0 overflow-hidden">
              <Table label="Tickets del desglose" className="min-w-[640px]">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Ticket</TableHeaderCell>
                    <TableHeaderCell>Proyecto</TableHeaderCell>
                    <TableHeaderCell className="text-right">
                      Horas
                    </TableHeaderCell>
                    <TableHeaderCell className="text-right">
                      USD
                    </TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {ticketRows.map(({ ticket, hours, usd }) => (
                    <TableRow key={ticket.id}>
                      <TableCell>
                        <Badge tone="neutral">{ticket.code}</Badge>
                        <span className="ml-2">{ticket.title}</span>
                      </TableCell>
                      <TableCell className="text-ink-muted">
                        {projectMap.get(ticket.projectId)?.name ?? "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {formatHours(hours)}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {formatUsd(usd)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {ticketRows.length === 0 && (
                <p className="p-4 text-sm text-ink-muted">
                  Sin tickets para estos filtros.
                </p>
              )}
            </Card>
          </div>
        )}
        {activeTab === "projects" && (
          <div
            id="dashboard-panel-projects"
            role="tabpanel"
            aria-labelledby="dashboard-tab-projects"
          >
            <Card className="min-w-0 overflow-hidden">
              <Table label="Proyectos del desglose" className="min-w-[640px]">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Proyecto</TableHeaderCell>
                    <TableHeaderCell className="text-right">
                      Horas
                    </TableHeaderCell>
                    <TableHeaderCell className="text-right">
                      USD
                    </TableHeaderCell>
                    <TableHeaderCell className="text-right">
                      Tickets
                    </TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {projectRows.map(({ project, hours, usd, ticketCount }) => (
                    <TableRow key={project.id}>
                      <TableCell className="font-medium">
                        {project.name}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {formatHours(hours)}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {formatUsd(usd)}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {ticketCount}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {projectRows.length === 0 && (
                <p className="p-4 text-sm text-ink-muted">
                  Sin proyectos para estos filtros.
                </p>
              )}
            </Card>
          </div>
        )}
        {activeTab === "yearly" && (
          <div
            id="dashboard-panel-yearly"
            role="tabpanel"
            aria-labelledby="dashboard-tab-yearly"
          >
            <YearlySummary
              entries={entries}
              year={summaryYear}
              years={years}
              onYearChange={setSummaryYear}
            />
          </div>
        )}
        {activeTab === "charts" && (
          <div
            id="dashboard-panel-charts"
            role="tabpanel"
            aria-labelledby="dashboard-tab-charts"
          >
            <ChartsSection
              entries={entries}
              tickets={tickets}
              projects={projects}
              year={summaryYear}
            />
          </div>
        )}
      </section>

      {timerState.status === "loading" && (
        <p className="sr-only" role="status">
          Recuperando el timer guardado…
        </p>
      )}
      <ConfirmDialog
        open={closureAction !== null}
        title={
          closureAction === "close"
            ? `¿Cerrar ${MONTH_NAMES[month - 1]} de ${year}?`
            : `¿Reabrir ${MONTH_NAMES[month - 1]} de ${year}?`
        }
        description={
          closureAction === "close"
            ? "No podrás crear, editar ni eliminar cargas con fechas de este mes hasta que lo reabras."
            : "Las cargas de este mes volverán a poder modificarse."
        }
        confirmLabel={closureAction === "close" ? "Cerrar mes" : "Reabrir mes"}
        danger={closureAction === "close"}
        onConfirm={() => void handleClosureAction()}
        onCancel={() => setClosureAction(null)}
      />
    </div>
  );
}
