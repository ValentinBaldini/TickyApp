import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  Loader2,
  Pencil,
  Play,
  Plus,
  Square,
  Tag,
  Trash2,
} from 'lucide-react';
import { useProjects } from '../../hooks/useProjects';
import { useTickets } from '../../hooks/useTickets';
import { useTimeEntries } from '../../hooks/useTimeEntries';
import { deleteTicket, setTicketActive } from '../../db/database';
import type { Ticket } from '../../types/ticket';
import { collator } from '../../utils/collator';
import { formatHours } from '../../utils/currency';
import { getProjectColor, getTicketHours } from '../../utils/ticketPresentation';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useGlobalTimer } from '../../hooks/useGlobalTimer';
import { EmptyState } from '../../components/ui/EmptyState';
import { TicketFormModal } from './TicketFormModal';

const PAGE_SIZE = 20;

export default function TicketsPage() {
  const { tickets, loading: ticketsLoading } = useTickets();
  const { entries, loading: entriesLoading, error: entriesError } = useTimeEntries();
  const { requestStart, state: timerState, busy: timerBusy } = useGlobalTimer();
  const { projects, loading: projectsLoading } = useProjects();
  const navigate = useNavigate();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Ticket | null>(null);
  const [ticketToDelete, setTicketToDelete] = useState<Ticket | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const activeProjects = useMemo(
    () => projects.filter((project) => project.active),
    [projects],
  );

  const projectMap = useMemo(
    () => new Map(projects.map((project) => [project.id, project])),
    [projects],
  );
  const hoursByTicket = useMemo(() => getTicketHours(entries), [entries]);

  const displayTickets = useMemo(() => {
    return [...tickets].sort((a, b) => {
      const pa = projectMap.get(a.projectId)?.name ?? '';
      const pb = projectMap.get(b.projectId)?.name ?? '';
      return collator.compare(pa, pb) || collator.compare(a.code, b.code);
    });
  }, [tickets, projectMap]);

  const pageCount = Math.max(1, Math.ceil(displayTickets.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageTickets = displayTickets.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  useEffect(() => {
    if (!note) return;
    const timeout = setTimeout(() => setNote(null), 6000);
    return () => clearTimeout(timeout);
  }, [note]);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (ticket: Ticket) => {
    setEditing(ticket);
    setFormOpen(true);
  };

  const handleToggleActive = async (ticket: Ticket) => {
    await setTicketActive(ticket.id, !ticket.active);
  };

  const handleDelete = async () => {
    if (!ticketToDelete) return;
    const { hardDeleted } = await deleteTicket(ticketToDelete.id);
    if (!hardDeleted) {
      setNote(
        'El ticket tiene cargas de horas asociadas, por lo que se desactivó en lugar de eliminarse.',
      );
    }
    setTicketToDelete(null);
  };

  if (ticketsLoading || entriesLoading || projectsLoading) {
    return (
      <div className="flex items-center justify-center py-24 text-ink-muted" role="status">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Cargando tickets…
      </div>
    );
  }

  const canCreateTicket = activeProjects.length > 0;
  const canStartTimer = (ticket: Ticket) =>
    ticket.active &&
    projectMap.get(ticket.projectId)?.active === true &&
    !timerBusy &&
    !(timerState.status === 'active' && timerState.session.ticketId === ticket.id);

  const renderProjectChip = (ticket: Ticket) => {
    const project = projectMap.get(ticket.projectId);
    if (!project) return <span className="text-ink-muted">Proyecto eliminado</span>;
    const color = getProjectColor(project.id);
    return (
      <span
        className="inline-flex min-w-0 max-w-[18rem] items-center gap-2 rounded-full border-outline border-stroke px-2.5 py-1 text-xs font-semibold text-ink"
        style={{ backgroundColor: `color-mix(in srgb, ${color} 18%, var(--ticky-surface))` }}
      >
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
        <span className="min-w-0 truncate">{project.name}</span>
      </span>
    );
  };

  const renderTimerButton = (ticket: Ticket, mobile = false) => (
    <Button
      variant="secondary"
      size="sm"
      className={mobile ? 'min-h-10 border-activity bg-activity-subtle text-activity-ink hover:bg-activity-subtle' : 'border-activity bg-activity-subtle text-activity-ink hover:bg-activity-subtle'}
      onClick={() => requestStart({ ticketId: ticket.id, projectId: ticket.projectId })}
      disabled={!canStartTimer(ticket)}
      aria-label={`Iniciar timer para ${ticket.code} — ${ticket.title}`}
      title={`Iniciar timer para ${ticket.code}`}
    >
      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
      Iniciar
    </Button>
  );

  const renderTicketActions = (ticket: Ticket, mobile = false) => (
    <div className={`flex items-center ${mobile ? 'gap-1' : 'justify-end gap-1'}`}>
      {renderTimerButton(ticket, mobile)}
      <Button variant="ghost" size="sm" onClick={() => openEdit(ticket)} aria-label={`Editar ${ticket.code}`} title={`Editar ${ticket.code}`}>
        <Pencil className="h-4 w-4" aria-hidden="true" />
        {mobile ? null : <span className="sr-only">Editar</span>}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => handleToggleActive(ticket)}
        aria-label={ticket.active ? `Desactivar ${ticket.code}` : `Activar ${ticket.code}`}
        title={ticket.active ? `Desactivar ${ticket.code}` : `Activar ${ticket.code}`}
      >
        {ticket.active ? <Square className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
        {mobile ? null : <span className="sr-only">{ticket.active ? 'Desactivar' : 'Activar'}</span>}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="text-danger hover:bg-danger-subtle hover:text-danger"
        onClick={() => setTicketToDelete(ticket)}
        aria-label={`Eliminar ${ticket.code}`}
        title={`Eliminar ${ticket.code}`}
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
        {mobile ? null : <span className="sr-only">Eliminar</span>}
      </Button>
    </div>
  );

  return (
    <section aria-labelledby="tickets-heading" className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-brand">Organización</p>
          <h1 id="tickets-heading" className="font-display text-2xl font-bold text-ink sm:text-3xl">Tickets</h1>
          <p className="mt-1 text-sm text-ink-muted">Elegí un ticket y empezá a registrar tu tiempo.</p>
        </div>
        <Button onClick={openCreate} disabled={!canCreateTicket}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nuevo ticket
        </Button>
      </header>

      {note ? (
        <div className="rounded-control border-outline border-warning bg-warning-subtle px-4 py-3 text-sm text-warning" role="status">
          {note}
        </div>
      ) : null}
      {entriesError ? (
        <div className="rounded-control border-outline border-danger bg-danger-subtle px-4 py-3 text-sm text-danger" role="alert">
          {entriesError} Las horas acumuladas pueden estar incompletas.
        </div>
      ) : null}

      {projects.length === 0 || (activeProjects.length === 0 && tickets.length === 0) ? (
        <EmptyState
          icon={<FolderKanban className="h-10 w-10" />}
          title="Todavía no hay proyectos activos."
          description="Creá o activá un proyecto para poder agregarle tickets."
          action={<Button variant="secondary" onClick={() => navigate('/proyectos')}>Crear o activar proyecto</Button>}
        />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={<Tag className="h-10 w-10" />}
          title="Todavía no hay tickets."
          description="Creá el primer ticket para empezar a registrar horas."
          action={canCreateTicket ? <Button onClick={openCreate}><Plus className="h-4 w-4" />Crear primer ticket</Button> : <Button variant="secondary" onClick={() => navigate('/proyectos')}>Activar un proyecto</Button>}
        />
      ) : (
        <>
          <Card className="hidden min-w-0 overflow-hidden sm:block">
            <div className="min-w-0 max-w-full overflow-x-auto" role="region" aria-label="Tabla de tickets" tabIndex={0}>
              <table className="ticky-table w-full min-w-[920px] table-fixed text-left text-sm">
                <colgroup>
                  <col className="w-1/4" />
                  <col className="w-[24%]" />
                  <col className="w-[12%]" />
                  <col className="w-[14%]" />
                  <col className="w-1/4" />
                </colgroup>
                <thead className="ticky-table-head">
                  <tr>
                    <th scope="col" className="ticky-table-header-cell">Ticket</th>
                    <th scope="col" className="ticky-table-header-cell">Proyecto</th>
                    <th scope="col" className="ticky-table-header-cell">Estado</th>
                    <th scope="col" className="ticky-table-header-cell text-right">Horas acumuladas</th>
                    <th scope="col" className="ticky-table-header-cell text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="ticky-table-body">
                  {pageTickets.map((ticket) => (
                    <tr className="ticky-table-row" key={ticket.id}>
                      <td className="ticky-table-cell">
                        <div className="flex min-w-0 max-w-sm items-center gap-2.5">
                          <Badge tone="neutral">{ticket.code}</Badge>
                          <span className="min-w-0 flex-1 truncate font-medium">{ticket.title}</span>
                        </div>
                      </td>
                      <td className="ticky-table-cell">{renderProjectChip(ticket)}</td>
                      <td className="ticky-table-cell">
                        <Badge tone={ticket.active ? 'success' : 'muted'}>{ticket.active ? 'Activo' : 'Inactivo'}</Badge>
                      </td>
                      <td className="ticky-table-cell text-right font-mono tabular-nums">{formatHours(hoursByTicket.get(ticket.id) ?? 0)}</td>
                      <td className="ticky-table-cell">{renderTicketActions(ticket)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid gap-3 sm:hidden">
            {pageTickets.map((ticket) => (
              <Card key={ticket.id} className="min-w-0 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="neutral">{ticket.code}</Badge>
                      <Badge tone={ticket.active ? 'success' : 'muted'}>{ticket.active ? 'Activo' : 'Inactivo'}</Badge>
                    </div>
                    <h2 className="mt-2 truncate font-semibold text-ink">{ticket.title}</h2>
                    <div className="mt-2">{renderProjectChip(ticket)}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-lg font-bold tabular-nums text-ink">{formatHours(hoursByTicket.get(ticket.id) ?? 0)}</p>
                    <p className="text-[11px] text-ink-muted">acumuladas</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stroke pt-3">
                  {renderTimerButton(ticket, true)}
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(ticket)} aria-label={`Editar ${ticket.code}`} title={`Editar ${ticket.code}`}><Pencil className="h-4 w-4" aria-hidden="true" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => handleToggleActive(ticket)} aria-label={ticket.active ? `Desactivar ${ticket.code}` : `Activar ${ticket.code}`} title={ticket.active ? `Desactivar ${ticket.code}` : `Activar ${ticket.code}`}>
                      {ticket.active ? <Square className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                    </Button>
                    <Button variant="ghost" size="sm" className="text-danger hover:bg-danger-subtle hover:text-danger" onClick={() => setTicketToDelete(ticket)} aria-label={`Eliminar ${ticket.code}`} title={`Eliminar ${ticket.code}`}><Trash2 className="h-4 w-4" aria-hidden="true" /></Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <nav className="flex flex-wrap items-center justify-between gap-3" aria-label="Paginación de tickets">
            <p className="text-xs text-ink-muted">
              Mostrando {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, displayTickets.length)} de {displayTickets.length}
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Anterior</Button>
              <Button variant="secondary" size="sm" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Siguiente</Button>
            </div>
          </nav>
        </>
      )}

      <TicketFormModal
        open={formOpen}
        editing={editing}
        projects={activeProjects}
        tickets={tickets}
        onClose={() => setFormOpen(false)}
      />

      <ConfirmDialog
        open={ticketToDelete !== null}
        title="¿Eliminar el ticket?"
        description={
          ticketToDelete ? (
            <>
              Se eliminará el ticket <Badge tone="neutral">{ticketToDelete.code}</Badge>{' '}
              — {ticketToDelete.title}.
            </>
          ) : undefined
        }
        confirmLabel="Eliminar"
        danger
        onConfirm={handleDelete}
        onCancel={() => setTicketToDelete(null)}
      />
    </section>
  );
}
