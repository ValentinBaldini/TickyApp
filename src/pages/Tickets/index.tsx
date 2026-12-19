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
  Timer,
} from 'lucide-react';
import { useProjects } from '../../hooks/useProjects';
import { useTickets } from '../../hooks/useTickets';
import { deleteTicket, setTicketActive } from '../../db/database';
import type { Ticket } from '../../types/ticket';
import { collator } from '../../utils/collator';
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

  const projectMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const project of projects) map.set(project.id, project.name);
    return map;
  }, [projects]);

  const displayTickets = useMemo(() => {
    return [...tickets].sort((a, b) => {
      const pa = projectMap.get(a.projectId) ?? '';
      const pb = projectMap.get(b.projectId) ?? '';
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
    const timer = setTimeout(() => setNote(null), 6000);
    return () => clearTimeout(timer);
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

  if (ticketsLoading || projectsLoading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Cargando tickets…
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Tickets</h1>
          <p className="mt-1 text-sm text-slate-500">
            Creá y administrá los tickets asociados a cada proyecto.
          </p>
        </div>
        <Button onClick={openCreate} disabled={activeProjects.length === 0}>
          <Plus className="h-4 w-4" />
          Nuevo ticket
        </Button>
      </div>

      {note ? (
        <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {note}
        </div>
      ) : null}

      {activeProjects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-10 w-10" />}
          title="Todavía no hay proyectos."
          description="Primero creá un proyecto y después vas a poder agregarle tickets."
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
          description="Creá el primer ticket para empezar a cargar horas."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Crear primer ticket
            </Button>
          }
        />
      ) : (
        <>
          <Card className="hidden overflow-hidden sm:block">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3 font-medium">Código</th>
                  <th className="px-4 py-3 font-medium">Título</th>
                  <th className="px-4 py-3 font-medium">Proyecto</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3 text-right font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageTickets.map((ticket) => (
                  <tr key={ticket.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Badge tone="neutral">{ticket.code}</Badge>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {ticket.title}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {projectMap.get(ticket.projectId) ?? '—'}
                    </td>
                    <td className="px-4 py-3">
                      {ticket.active ? (
                        <Badge tone="success">Activo</Badge>
                      ) : (
                        <Badge tone="muted">Inactivo</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => requestStart({ ticketId: ticket.id, projectId: ticket.projectId })}
                          disabled={!ticket.active || !activeProjects.some((project) => project.id === ticket.projectId) || timerBusy || (timerState.status === 'active' && timerState.session.ticketId === ticket.id)}
                          aria-label={`Iniciar timer para ${ticket.code}`}
                        >
                          <Timer className="h-4 w-4" />
                          <span className="sr-only">Iniciar timer</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(ticket)}
                          aria-label={`Editar ${ticket.code}`}
                        >
                          <Pencil className="h-4 w-4" />
                          <span className="sr-only">Editar</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleActive(ticket)}
                          aria-label={
                            ticket.active
                              ? `Desactivar ${ticket.code}`
                              : `Activar ${ticket.code}`
                          }
                        >
                          {ticket.active ? (
                            <Square className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                          <span className="sr-only">
                            {ticket.active ? 'Desactivar' : 'Activar'}
                          </span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => setTicketToDelete(ticket)}
                          aria-label={`Eliminar ${ticket.code}`}
                        >
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Eliminar</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="grid gap-3 sm:hidden">
          {pageTickets.map((ticket) => (
            <Card key={ticket.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral">{ticket.code}</Badge>
                    {ticket.active ? (
                      <Badge tone="success">Activo</Badge>
                    ) : (
                      <Badge tone="muted">Inactivo</Badge>
                    )}
                  </div>
                  <p className="mt-2 truncate font-medium text-slate-900">
                    {ticket.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {projectMap.get(ticket.projectId) ?? '—'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => requestStart({ ticketId: ticket.id, projectId: ticket.projectId })}
                    disabled={!ticket.active || !activeProjects.some((project) => project.id === ticket.projectId) || timerBusy || (timerState.status === 'active' && timerState.session.ticketId === ticket.id)}
                    aria-label={`Iniciar timer para ${ticket.code}`}
                  >
                    <Timer className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEdit(ticket)}
                    aria-label={`Editar ${ticket.code}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleActive(ticket)}
                    aria-label={
                      ticket.active
                        ? `Desactivar ${ticket.code}`
                        : `Activar ${ticket.code}`
                    }
                  >
                    {ticket.active ? (
                      <Square className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => setTicketToDelete(ticket)}
                    aria-label={`Eliminar ${ticket.code}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Mostrando {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, displayTickets.length)} de {displayTickets.length}
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Anterior</Button>
            <Button variant="secondary" size="sm" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Siguiente</Button>
          </div>
        </div>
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
    </div>
  );
}
