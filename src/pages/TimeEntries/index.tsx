import { Fragment, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Clock, FileSpreadsheet, FolderKanban, Loader2, Lock, Pencil, Search, SlidersHorizontal, Tag, Trash2 } from 'lucide-react';
import { useProjects } from '../../hooks/useProjects';
import { useTickets } from '../../hooks/useTickets';
import { useTimeEntries } from '../../hooks/useTimeEntries';
import { useDefaultHourlyRate } from '../../hooks/useSettings';
import { useMonthlyClosures } from '../../hooks/useMonthlyClosures';
import { deleteTimeEntry } from '../../db/database';
import { exportExcel } from '../../services/excel.service';
import type { Project } from '../../types/project';
import type { Ticket } from '../../types/ticket';
import type { TimeEntry } from '../../types/timeEntry';
import { calculateEntryTotal } from '../../utils/calculations';
import { formatHours, formatUsd } from '../../utils/currency';
import { formatDate } from '../../utils/dates';
import { groupTimeEntriesByDate } from '../../utils/timeEntryGroups';
import { isDateInClosedMonth } from '../../utils/monthlyClosures';
import { collator } from '../../utils/collator';
import { Badge } from '../../components/ui/Badge';
import { TicketCodeBadge } from '../../components/ui/TicketCodeBadge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../components/ui/Table';
import { TimeEntryForm } from './TimeEntryForm';

const tableHeaders: Array<{ label: string; numeric?: boolean }> = [
  { label: 'Fecha' },
  { label: 'Proyecto' },
  { label: 'Ticket' },
  { label: 'Horas', numeric: true },
  { label: 'USD/h', numeric: true },
  { label: 'Total USD', numeric: true },
  { label: 'Descripción' },
];

type SortField = 'date' | 'project' | 'ticket' | 'hours' | 'total';
type SortDirection = 'asc' | 'desc';
const PAGE_SIZE = 20;

export default function TimeEntriesPage() {
  const { entries, loading: entriesLoading } = useTimeEntries();
  const { projects, loading: projectsLoading } = useProjects();
  const { tickets, loading: ticketsLoading } = useTickets();
  const { rate, loading: rateLoading } = useDefaultHourlyRate();
  const { closures, loading: closuresLoading } = useMonthlyClosures();
  const navigate = useNavigate();
  const [editing, setEditing] = useState<TimeEntry | null>(null);
  const [entryToDelete, setEntryToDelete] = useState<TimeEntry | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterProjectId, setFilterProjectId] = useState('');
  const [filterTicketId, setFilterTicketId] = useState('');
  const [descriptionQuery, setDescriptionQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [page, setPage] = useState(1);
  const [exportError, setExportError] = useState<string | null>(null);

  const loading = entriesLoading || projectsLoading || ticketsLoading || rateLoading || closuresLoading;

  const projectMap = useMemo(() => {
    const map = new Map<string, Project>();
    for (const project of projects) map.set(project.id, project);
    return map;
  }, [projects]);

  const ticketMap = useMemo(() => {
    const map = new Map<string, Ticket>();
    for (const ticket of tickets) map.set(ticket.id, ticket);
    return map;
  }, [tickets]);

  const filteredEntries = useMemo(() => {
    const normalizedQuery = descriptionQuery.trim().toLocaleLowerCase('es');
    return entries.filter((entry) => {
      const ticket = ticketMap.get(entry.ticketId);
      if (dateFrom && entry.date < dateFrom) return false;
      if (dateTo && entry.date > dateTo) return false;
      if (filterProjectId && ticket?.projectId !== filterProjectId) return false;
      if (filterTicketId && entry.ticketId !== filterTicketId) return false;
      if (normalizedQuery && !entry.description?.toLocaleLowerCase('es').includes(normalizedQuery)) return false;
      return true;
    });
  }, [entries, ticketMap, dateFrom, dateTo, filterProjectId, filterTicketId, descriptionQuery]);

  const sortedEntries = useMemo(() => {
    const direction = sortDirection === 'asc' ? 1 : -1;
    return [...filteredEntries].sort((a, b) => {
      if (sortField === 'date') return direction * (a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
      if (sortField === 'hours') return direction * (a.hours - b.hours);
      if (sortField === 'total') return direction * (calculateEntryTotal(a) - calculateEntryTotal(b));
      const ticketA = ticketMap.get(a.ticketId);
      const ticketB = ticketMap.get(b.ticketId);
      const valueA = sortField === 'project'
        ? projectMap.get(ticketA?.projectId ?? '')?.name ?? ''
        : ticketA ? `${ticketA.code} ${ticketA.title}` : '';
      const valueB = sortField === 'project'
        ? projectMap.get(ticketB?.projectId ?? '')?.name ?? ''
        : ticketB ? `${ticketB.code} ${ticketB.title}` : '';
      return direction * collator.compare(valueA, valueB);
    });
  }, [filteredEntries, sortField, sortDirection, ticketMap, projectMap]);

  const pageCount = Math.max(1, Math.ceil(sortedEntries.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageEntries = sortedEntries.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const pageGroups = useMemo(() => groupTimeEntriesByDate(pageEntries), [pageEntries]);
  const activeFilterCount = [dateFrom, dateTo, filterProjectId, filterTicketId, descriptionQuery.trim()].filter(Boolean).length;

  const totals = useMemo(() => {
    let hours = 0;
    let total = 0;
    for (const entry of filteredEntries) {
      hours += entry.hours;
      total += calculateEntryTotal(entry);
    }
    return { hours, total };
  }, [filteredEntries]);

  const filterTickets = useMemo(
    () => tickets.filter((ticket) => {
      const project = projectMap.get(ticket.projectId);
      return project?.active && (!filterProjectId || ticket.projectId === filterProjectId);
    }),
    [tickets, filterProjectId, projectMap],
  );

  const activeProjects = useMemo(
    () => projects.filter((project) => project.active),
    [projects],
  );

  const handleDelete = async () => {
    if (!entryToDelete) return;
    await deleteTimeEntry(entryToDelete.id);
    setEntryToDelete(null);
  };

  const handleExport = async () => {
    setExportError(null);
    try {
      const ticketIds = new Set(filteredEntries.map((entry) => entry.ticketId));
      const filteredTickets = tickets.filter((ticket) => ticketIds.has(ticket.id));
      const projectIds = new Set(filteredTickets.map((ticket) => ticket.projectId));
      await exportExcel({
        entries: filteredEntries,
        tickets: filteredTickets,
        projects: projects.filter((project) => projectIds.has(project.id)),
      });
    } catch {
      setExportError('No se pudo exportar el Excel filtrado.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-ink-muted">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Cargando horas…
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="ticky-page-title">Cargas</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Registrá las horas trabajadas por ticket.
          </p>
        </div>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-10 w-10" />}
          title="Todavía no hay proyectos."
          description="Creá un proyecto y sus tickets antes de cargar horas."
          action={
            <Button variant="secondary" onClick={() => navigate('/proyectos')}>
              Ir a Proyectos
            </Button>
          }
        />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={<Tag className="h-10 w-10" />}
          title="Todavía no hay tickets."
          description="Creá un ticket en un proyecto para empezar a cargar horas."
          action={
            <Button onClick={() => navigate('/tickets')}>
              Crear ticket
            </Button>
          }
        />
      ) : (
        <>
          <Card className="p-4 sm:p-5">
            <h2 className="ticky-card-title mb-4">
              Registrar horas
            </h2>
            <TimeEntryForm
              editing={null}
              projects={projects}
              tickets={tickets}
              entries={entries}
              defaultHourlyRate={rate}
              closures={closures}
              onDone={() => {}}
            />
          </Card>

          <div className="mt-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="ticky-section-title">
                Historial de cargas
              </h2>
              {entries.length > 0 && (
                <p className="text-xs text-ink-muted">
                  {filteredEntries.length} de {entries.length}{' '}
                  {filteredEntries.length === 1 ? 'carga' : 'cargas'} — {formatHours(totals.hours)} ·{' '}
                  {formatUsd(totals.total)}
                </p>
              )}
            </div>

            {entries.length === 0 ? (
              <EmptyState
                icon={<Clock className="h-10 w-10" />}
                title="Todavía no hay cargas."
                description="La primera carga que registres va a aparecer acá."
              />
            ) : (
              <>
                <Card className="mb-4 overflow-hidden">
                  <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-end">
                    <div className="sm:min-w-48 sm:flex-1">
                      <Field label="Buscar descripción">
                        <div className="relative">
                          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
                          <Input className="pl-9" value={descriptionQuery} onChange={(event) => { setDescriptionQuery(event.target.value); setPage(1); }} placeholder="Buscar en cargas" />
                        </div>
                      </Field>
                    </div>
                    <details className="group sm:ml-auto">
                      <summary className="flex min-h-10 cursor-pointer list-none items-center justify-center gap-2 rounded-control border-outline border-stroke bg-surface px-3 text-sm font-semibold text-ink shadow-soft hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
                        <SlidersHorizontal aria-hidden="true" className="size-4" />
                        Filtros
                        {activeFilterCount > 0 ? <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-brand-contrast">{activeFilterCount}</span> : null}
                        <ChevronDown aria-hidden="true" className="size-4 transition-transform group-open:rotate-180" />
                      </summary>
                      <div className="mt-3 grid gap-3 border-t border-stroke pt-3 sm:grid-cols-2 lg:grid-cols-3">
                    <Field label="Desde">
                      <Input type="date" value={dateFrom} onChange={(event) => { setDateFrom(event.target.value); setPage(1); }} />
                    </Field>
                    <Field label="Hasta">
                      <Input type="date" value={dateTo} onChange={(event) => { setDateTo(event.target.value); setPage(1); }} />
                    </Field>
                    <Field label="Proyecto">
                      <Select value={filterProjectId} onChange={(event) => { setFilterProjectId(event.target.value); setFilterTicketId(''); setPage(1); }}>
                        <option value="">Todos los proyectos</option>
                        {activeProjects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
                      </Select>
                    </Field>
                    <Field label="Ticket">
                      <Select value={filterTicketId} onChange={(event) => { setFilterTicketId(event.target.value); setPage(1); }}>
                        <option value="">Todos los tickets</option>
                        {filterTickets.map((ticket) => <option key={ticket.id} value={ticket.id}>{ticket.code} — {ticket.title}</option>)}
                      </Select>
                    </Field>
                    <Field label="Orden">
                      <div className="flex gap-2">
                        <Select value={sortField} onChange={(event) => { setSortField(event.target.value as SortField); setPage(1); }}>
                          <option value="date">Fecha</option>
                          <option value="project">Proyecto</option>
                          <option value="ticket">Ticket</option>
                          <option value="hours">Horas</option>
                          <option value="total">Total USD</option>
                        </Select>
                        <Select value={sortDirection} onChange={(event) => { setSortDirection(event.target.value as SortDirection); setPage(1); }} className="max-w-32">
                          <option value="desc">Descendente</option>
                          <option value="asc">Ascendente</option>
                        </Select>
                      </div>
                    </Field>
                    {activeFilterCount > 0 ? (
                      <div className="flex items-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => { setDateFrom(''); setDateTo(''); setFilterProjectId(''); setFilterTicketId(''); setDescriptionQuery(''); setPage(1); }}
                        >
                          Limpiar filtros
                        </Button>
                      </div>
                    ) : null}
                  </div>
                    </details>
                    <div className="flex flex-wrap items-center gap-2 sm:pb-0.5">
                      {exportError ? <p className="mr-auto text-sm text-danger">{exportError}</p> : null}
                      <Button variant="secondary" onClick={handleExport} disabled={filteredEntries.length === 0}>
                        <FileSpreadsheet className="h-4 w-4" />
                        Exportar
                      </Button>
                    </div>
                  </div>
                </Card>

                {filteredEntries.length === 0 ? (
                  <EmptyState
                    icon={<Clock className="h-10 w-10" />}
                    title="No hay cargas que coincidan con los filtros."
                    description="Probá con otro rango, proyecto, ticket o texto."
                  />
                ) : (
                  <>
                <Card className="hidden overflow-hidden sm:block">
                <Table label="Tabla de cargas" className="min-w-[1000px] table-fixed">
                    <colgroup>
                      <col className="w-[12%]" />
                      <col className="w-[16%]" />
                      <col className="w-[22%]" />
                      <col className="w-[8%]" />
                      <col className="w-[8%]" />
                      <col className="w-[10%]" />
                      <col className="w-[15%]" />
                      <col className="w-[9%]" />
                    </colgroup>
                    <TableHead>
                      <tr>
                        {tableHeaders.map((header) => (
                          <TableHeaderCell key={header.label} className={header.numeric ? 'text-right' : undefined}>
                            {header.label}
                          </TableHeaderCell>
                        ))}
                        <TableHeaderCell className="text-right">
                          Acciones
                        </TableHeaderCell>
                      </tr>
                    </TableHead>
                    <TableBody>
                      {pageGroups.map((group) => (
                        <Fragment key={group.date}>
                        <tr className="border-b border-stroke bg-surface-raised">
                          <th scope="row" colSpan={tableHeaders.length + 1} className="px-4 py-2.5 text-left font-display text-sm font-semibold capitalize text-ink">
                            {new Date(`${group.date}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric' })} · <span className="font-mono text-activity-ink">{formatHours(group.hours)}</span>
                          </th>
                        </tr>
                        {group.entries.map((entry) => {
                        const ticket = ticketMap.get(entry.ticketId);
                        const project = projectMap.get(ticket?.projectId ?? '');
                        const monthIsClosed = isDateInClosedMonth(entry.date, closures);
                        return (
                          <TableRow key={entry.id}>
                            <TableCell className="whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5">
                                {formatDate(entry.date)}
                                {monthIsClosed ? <Lock className="h-3.5 w-3.5 text-warning" aria-label="Mes cerrado" /> : null}
                              </span>
                            </TableCell>
                            <TableCell className="text-ink-muted">
                              {project?.name ?? '—'}
                            </TableCell>
                            <TableCell>
                              {ticket ? (
                                <div className="flex flex-col">
                                  <TicketCodeBadge code={ticket.code} projectId={ticket.projectId} projectColor={project?.color} />
                                  <span
                                    className="mt-1 break-words text-sm text-ink-muted"
                                  >
                                    {ticket.title}
                                  </span>
                                </div>
                              ) : (
                                '—'
                              )}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-right font-mono font-medium tabular-nums">
                              {formatHours(entry.hours)}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-right font-mono tabular-nums text-ink-muted">
                              {formatUsd(entry.hourlyRate)}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-right font-mono font-medium tabular-nums">
                              {formatUsd(calculateEntryTotal(entry))}
                            </TableCell>
                            <TableCell className="max-w-[240px]">
                              {entry.description ? (
                                <span
                                  className="block break-words text-ink-muted"
                                >
                                  {entry.description}
                                </span>
                              ) : (
                                <span className="text-stroke">—</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setEditing(entry)}
                                  disabled={monthIsClosed}
                                  aria-label="Editar carga"
                                >
                                  <Pencil className="h-4 w-4" />
                                  <span className="sr-only">Editar</span>
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-danger hover:bg-danger-subtle hover:text-danger"
                                  onClick={() => setEntryToDelete(entry)}
                                  disabled={monthIsClosed}
                                  aria-label="Eliminar carga"
                                >
                                  <Trash2 className="h-4 w-4" />
                                  <span className="sr-only">Eliminar</span>
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                        })}
                        </Fragment>
                      ))}
                    </TableBody>
                </Table>
              </Card>

              <div className="grid gap-3 sm:hidden">
                {pageGroups.map((group) => (
                  <section key={group.date} aria-label={`Cargas del ${formatDate(group.date)}`}>
                    <h3 className="mb-2 flex items-center justify-between gap-3 px-1 font-display text-sm font-semibold capitalize text-ink">
                      <span>{new Date(`${group.date}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric' })}</span>
                      <span className="font-mono text-xs text-activity-ink">{formatHours(group.hours)}</span>
                    </h3>
                    <div className="grid min-w-0 gap-2">
                {group.entries.map((entry) => {
                  const ticket = ticketMap.get(entry.ticketId);
                  const project = projectMap.get(ticket?.projectId ?? '');
                  const monthIsClosed = isDateInClosedMonth(entry.date, closures);
                  return (
                    <Card key={entry.id} className="min-w-0 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {ticket ? (
                              <TicketCodeBadge code={ticket.code} projectId={ticket.projectId} projectColor={project?.color} />
                            ) : (
                              <Badge tone="neutral">Sin ticket</Badge>
                            )}
                            <span className="text-xs font-medium text-ink-muted">
                              {formatDate(entry.date)}
                            </span>
                            {monthIsClosed ? <Lock className="h-3.5 w-3.5 text-warning" aria-label="Mes cerrado" /> : null}
                          </div>
                          {ticket?.title ? (
                            <p className="mt-2 break-words text-sm font-medium text-ink">
                              {ticket.title}
                            </p>
                          ) : null}
                          <p className="mt-1 text-xs text-ink-muted">
                            {project?.name ?? '—'}
                          </p>
                          {entry.description ? (
                            <p className="mt-2 break-words text-sm text-ink-muted">
                              {entry.description}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-2">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditing(entry)}
                              disabled={monthIsClosed}
                              aria-label="Editar carga"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-danger hover:bg-danger-subtle hover:text-danger"
                              onClick={() => setEntryToDelete(entry)}
                              disabled={monthIsClosed}
                              aria-label="Eliminar carga"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-ink">
                              {formatUsd(calculateEntryTotal(entry))}
                            </p>
                            <p className="text-xs text-ink-muted">
                              {formatHours(entry.hours)} ·{' '}
                              {formatUsd(entry.hourlyRate)}/h
                            </p>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
                    </div>
                  </section>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-xs text-ink-muted">
                  Mostrando {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, sortedEntries.length)} de {sortedEntries.length}
                </p>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Anterior</Button>
                  <Button variant="secondary" size="sm" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Siguiente</Button>
                </div>
              </div>
               </>
                )}
              </>
            )}
          </div>
        </>
      )}

      {editing ? (
        <Modal
          open
          title={`Editar carga — ${ticketMap.get(editing.ticketId)?.code ?? ''}`}
          size="xl"
          onClose={() => setEditing(null)}
        >
          <TimeEntryForm
            key={editing.id}
            editing={editing}
            projects={projects}
            tickets={tickets}
            entries={entries}
            defaultHourlyRate={rate}
            closures={closures}
            onDone={() => setEditing(null)}
          />
        </Modal>
      ) : null}

      <ConfirmDialog
        open={entryToDelete !== null}
        title="¿Eliminar la carga?"
        description={
          entryToDelete
            ? `Se eliminará la carga del ${formatDate(entryToDelete.date)} (${formatHours(entryToDelete.hours)} — ${formatUsd(calculateEntryTotal(entryToDelete))}).`
            : undefined
        }
        confirmLabel="Eliminar"
        danger
        onConfirm={handleDelete}
        onCancel={() => setEntryToDelete(null)}
      />
    </div>
  );
}
