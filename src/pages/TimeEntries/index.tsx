import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, FileSpreadsheet, FolderKanban, Loader2, Lock, Pencil, Tag, Trash2 } from 'lucide-react';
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
import { isDateInClosedMonth } from '../../utils/monthlyClosures';
import { collator } from '../../utils/collator';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { TimeEntryForm } from './TimeEntryForm';
import { TimerStartButton } from '../../components/layout/TimerStartButton';

const tableHeaders = [
  'Fecha',
  'Proyecto',
  'Ticket',
  'Horas',
  'USD/h',
  'Total USD',
  'Descripción',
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
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Cargando cargas…
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Cargas</h1>
          <p className="mt-1 text-sm text-slate-500">
            Registrá las horas trabajadas por ticket.
          </p>
        </div>
        <TimerStartButton />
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
          description="Creá el primer ticket de un proyecto para empezar a cargar horas."
          action={
            <Button variant="secondary" onClick={() => navigate('/tickets')}>
              Ir a Tickets
            </Button>
          }
        />
      ) : (
        <>
          <Card className="p-5">
            <h2 className="mb-4 text-sm font-semibold text-slate-900">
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
              <h2 className="text-sm font-semibold text-slate-900">
                Historial de cargas
              </h2>
              {entries.length > 0 && (
                <p className="text-xs text-slate-500">
                  {filteredEntries.length} de {entries.length}{' '}
                  {filteredEntries.length === 1 ? 'carga' : 'cargas'} — {formatHours(totals.hours)} ·{' '}
                  {formatUsd(totals.total)}
                </p>
              )}
            </div>

            {entries.length === 0 ? (
              <EmptyState
                icon={<Clock className="h-10 w-10" />}
                title="Todavía no hay cargas de horas."
                description="La primera carga que registres va a aparecer acá."
              />
            ) : (
              <>
                <Card className="mb-4 p-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
                    <Field label="Descripción">
                      <Input value={descriptionQuery} onChange={(event) => { setDescriptionQuery(event.target.value); setPage(1); }} placeholder="Buscar texto" />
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
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
                    {exportError ? <p className="mr-auto text-sm text-red-600">{exportError}</p> : null}
                    <Button variant="secondary" onClick={handleExport} disabled={filteredEntries.length === 0}>
                      <FileSpreadsheet className="h-4 w-4" />
                      Exportar filtrado
                    </Button>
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
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                        {tableHeaders.map((header) => (
                          <th key={header} className="px-4 py-3 font-medium">
                            {header}
                          </th>
                        ))}
                        <th className="px-4 py-3 text-right font-medium">
                          Acciones
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pageEntries.map((entry) => {
                        const ticket = ticketMap.get(entry.ticketId);
                        const project = projectMap.get(ticket?.projectId ?? '');
                        const monthIsClosed = isDateInClosedMonth(entry.date, closures);
                        return (
                          <tr key={entry.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 whitespace-nowrap text-slate-700">
                              <span className="inline-flex items-center gap-1.5">
                                {formatDate(entry.date)}
                                {monthIsClosed ? <Lock className="h-3.5 w-3.5 text-amber-600" aria-label="Mes cerrado" /> : null}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-slate-500">
                              {project?.name ?? '—'}
                            </td>
                            <td className="px-4 py-3">
                              {ticket ? (
                                <div className="flex flex-col">
                                  <Badge tone="neutral">{ticket.code}</Badge>
                                  <span
                                    className="mt-1 max-w-[220px] truncate text-xs text-slate-500"
                                    title={ticket.title}
                                  >
                                    {ticket.title}
                                  </span>
                                </div>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-900">
                              {formatHours(entry.hours)}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                              {formatUsd(entry.hourlyRate)}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-900">
                              {formatUsd(calculateEntryTotal(entry))}
                            </td>
                            <td className="max-w-[240px] px-4 py-3">
                              {entry.description ? (
                                <span
                                  className="block truncate text-slate-500"
                                  title={entry.description}
                                >
                                  {entry.description}
                                </span>
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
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
                                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                                  onClick={() => setEntryToDelete(entry)}
                                  disabled={monthIsClosed}
                                  aria-label="Eliminar carga"
                                >
                                  <Trash2 className="h-4 w-4" />
                                  <span className="sr-only">Eliminar</span>
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>

              <div className="grid gap-3 sm:hidden">
                {pageEntries.map((entry) => {
                  const ticket = ticketMap.get(entry.ticketId);
                  const project = projectMap.get(ticket?.projectId ?? '');
                  const monthIsClosed = isDateInClosedMonth(entry.date, closures);
                  return (
                    <Card key={entry.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="neutral">
                              {ticket?.code ?? 'Sin ticket'}
                            </Badge>
                            <span className="text-xs font-medium text-slate-500">
                              {formatDate(entry.date)}
                            </span>
                            {monthIsClosed ? <Lock className="h-3.5 w-3.5 text-amber-600" aria-label="Mes cerrado" /> : null}
                          </div>
                          {ticket?.title ? (
                            <p className="mt-2 truncate text-sm font-medium text-slate-900">
                              {ticket.title}
                            </p>
                          ) : null}
                          <p className="mt-1 text-xs text-slate-500">
                            {project?.name ?? '—'}
                          </p>
                          {entry.description ? (
                            <p className="mt-2 line-clamp-2 text-xs text-slate-500">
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
                              className="text-red-600 hover:bg-red-50 hover:text-red-700"
                              onClick={() => setEntryToDelete(entry)}
                              disabled={monthIsClosed}
                              aria-label="Eliminar carga"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-slate-900">
                              {formatUsd(calculateEntryTotal(entry))}
                            </p>
                            <p className="text-xs text-slate-500">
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
              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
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
