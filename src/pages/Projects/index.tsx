import { useEffect, useMemo, useState } from 'react';
import {
  FolderKanban,
  Loader2,
  Pencil,
  Play,
  Plus,
  Square,
  Ticket,
  Trash2,
} from 'lucide-react';
import { useProjects } from '../../hooks/useProjects';
import { useTickets } from '../../hooks/useTickets';
import { useTimeEntries } from '../../hooks/useTimeEntries';
import { deleteProject, setProjectActive } from '../../db/database';
import type { Project } from '../../types/project';
import { collator } from '../../utils/collator';
import { formatHours, formatUsd } from '../../utils/currency';
import { calculateProjectMonthTotals } from '../../utils/calculations';
import { getProjectColor } from '../../utils/ticketPresentation';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { ProjectFormModal } from './ProjectFormModal';

export default function ProjectsPage() {
  const { projects, loading: projectsLoading, error: projectsError } = useProjects();
  const { tickets, loading: ticketsLoading, error: ticketsError } = useTickets();
  const { entries, loading: entriesLoading, error: entriesError } = useTimeEntries();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const period = useMemo(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  }, []);
  const monthLabel = new Date(period.year, period.month - 1, 1).toLocaleDateString(
    'es-AR',
    { month: 'long', year: 'numeric' },
  );

  const displayProjects = useMemo(
    () => [...projects].sort(
      (a, b) => Number(b.active) - Number(a.active) || collator.compare(a.name, b.name),
    ),
    [projects],
  );
  const projectTotals = useMemo(
    () => calculateProjectMonthTotals(entries, tickets, period.year, period.month),
    [entries, tickets, period],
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

  const openEdit = (project: Project) => {
    setEditing(project);
    setFormOpen(true);
  };

  const handleToggleActive = async (project: Project) => {
    await setProjectActive(project.id, !project.active);
  };

  const handleDelete = async () => {
    if (!projectToDelete) return;
    const { hardDeleted } = await deleteProject(projectToDelete.id);
    if (!hardDeleted) {
      setNote(
        'El proyecto tiene tickets asociados, por lo que se desactivó en lugar de eliminarse.',
      );
    }
    setProjectToDelete(null);
  };

  const loading = projectsLoading || ticketsLoading || entriesLoading;
  const error = projectsError ?? ticketsError ?? entriesError;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-ink-muted" role="status">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />
        Cargando proyectos…
      </div>
    );
  }

  return (
    <section className="space-y-6" aria-labelledby="projects-heading">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-sm font-semibold capitalize text-activity-ink">
            Resumen · {monthLabel}
          </p>
          <h1 id="projects-heading" className="text-3xl font-bold tracking-tight text-ink">
            Proyectos
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Tus equipos, tickets y tiempo registrado este mes.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nuevo proyecto
        </Button>
      </header>

      {note ? (
        <div className="rounded-control border-outline border-warning bg-warning-subtle px-4 py-3 text-sm text-warning" role="status">
          {note}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-control border-outline border-danger bg-danger-subtle px-4 py-3 text-sm text-danger" role="alert">
          {error}
        </div>
      ) : null}

      {displayProjects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-10 w-10" aria-hidden="true" />}
          title="Todavía no hay proyectos."
          description="Creá tu primer proyecto para empezar a cargar horas."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Crear primer proyecto
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Proyectos">
          {displayProjects.map((project) => {
            const total = projectTotals.get(project.id) ?? {
              hours: 0,
              usd: 0,
              ticketCount: 0,
            };
            const color = getProjectColor(project.id);

            return (
              <Card
                key={project.id}
                className="flex min-w-0 flex-col overflow-hidden transition-shadow hover:shadow-raised"
              >
                <div className="h-1.5" style={{ backgroundColor: color }} aria-hidden="true" />
                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className="mt-1.5 size-3 shrink-0 rounded-full ring-4 ring-(--project-tint)"
                        style={{
                          backgroundColor: color,
                          '--project-tint': `color-mix(in srgb, ${color} 18%, var(--ticky-surface))`,
                        } as React.CSSProperties}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <h2 className="break-words text-lg font-bold leading-snug text-ink">
                          {project.name}
                        </h2>
                        <Badge tone={project.active ? 'success' : 'muted'} className="mt-2">
                          {project.active ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(project)}
                        aria-label={`Editar ${project.name}`}
                        title={`Editar ${project.name}`}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleToggleActive(project)}
                        aria-label={project.active ? `Desactivar ${project.name}` : `Activar ${project.name}`}
                        title={project.active ? `Desactivar ${project.name}` : `Activar ${project.name}`}
                      >
                        {project.active ? <Square className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-danger hover:bg-danger-subtle hover:text-danger"
                        onClick={() => setProjectToDelete(project)}
                        aria-label={`Eliminar ${project.name}`}
                        title={`Eliminar ${project.name}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-2 border-t border-stroke pt-4">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Horas</p>
                      <p className="mt-1 truncate font-mono text-sm font-bold tabular-nums text-activity-ink" title={formatHours(total.hours)}>
                        {formatHours(total.hours)}
                      </p>
                    </div>
                    <div className="min-w-0 border-x border-stroke px-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Tickets</p>
                      <p className="mt-1 inline-flex items-center gap-1 font-mono text-sm font-bold tabular-nums text-ink">
                        <Ticket className="size-3.5 text-ink-muted" aria-hidden="true" />
                        {total.ticketCount}
                      </p>
                    </div>
                    <div className="min-w-0 text-right">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Total USD</p>
                      <p className="mt-1 truncate font-mono text-sm font-bold tabular-nums text-ink" title={formatUsd(total.usd)}>
                        {formatUsd(total.usd)}
                      </p>
                    </div>
                  </div>

                  {total.hours === 0 ? (
                    <p className="mt-4 rounded-control bg-surface-raised px-3 py-2 text-xs text-ink-muted">
                      Sin actividad este mes
                    </p>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ProjectFormModal
        open={formOpen}
        editing={editing}
        projects={projects}
        onClose={() => setFormOpen(false)}
      />

      <ConfirmDialog
        open={projectToDelete !== null}
        title="¿Eliminar el proyecto?"
        description={
          projectToDelete ? (
            <>
              Se eliminará <strong>{projectToDelete.name}</strong>.
              {projectToDelete.active ? '' : ' Ya estaba desactivado.'}
            </>
          ) : undefined
        }
        confirmLabel="Eliminar"
        danger
        onConfirm={handleDelete}
        onCancel={() => setProjectToDelete(null)}
      />
    </section>
  );
}
