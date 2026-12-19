import { useEffect, useMemo, useState } from 'react';
import {
  FolderKanban,
  Loader2,
  Pencil,
  Play,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import { useProjects } from '../../hooks/useProjects';
import { deleteProject, setProjectActive } from '../../db/database';
import type { Project } from '../../types/project';
import { collator } from '../../utils/collator';
import { formatDate } from '../../utils/dates';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { ProjectFormModal } from './ProjectFormModal';

export default function ProjectsPage() {
  const { projects, loading } = useProjects();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const displayProjects = useMemo(() => {
    return [...projects].sort(
      (a, b) =>
        Number(b.active) - Number(a.active) ||
        collator.compare(a.name, b.name),
    );
  }, [projects]);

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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Cargando proyectos…
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Proyectos</h1>
          <p className="mt-1 text-sm text-slate-500">
            Administrá los proyectos en los que trabajás.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Nuevo proyecto
        </Button>
      </div>

      {note ? (
        <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {note}
        </div>
      ) : null}

      {displayProjects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-10 w-10" />}
          title="Todavía no hay proyectos."
          description="Creá tu primer proyecto para empezar a cargar horas."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Crear primer proyecto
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
                  <th className="px-4 py-3 font-medium">Nombre</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3 font-medium">Creado</th>
                  <th className="px-4 py-3 text-right font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayProjects.map((project) => (
                  <tr key={project.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {project.name}
                    </td>
                    <td className="px-4 py-3">
                      {project.active ? (
                        <Badge tone="success">Activo</Badge>
                      ) : (
                        <Badge tone="muted">Inactivo</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {formatDate(project.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(project)}
                          aria-label={`Editar ${project.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                          <span className="sr-only">Editar</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleActive(project)}
                          aria-label={
                            project.active
                              ? `Desactivar ${project.name}`
                              : `Activar ${project.name}`
                          }
                        >
                          {project.active ? (
                            <Square className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                          <span className="sr-only">
                            {project.active ? 'Desactivar' : 'Activar'}
                          </span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => setProjectToDelete(project)}
                          aria-label={`Eliminar ${project.name}`}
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
          {displayProjects.map((project) => (
            <Card key={project.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">
                    {project.name}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {project.active ? (
                      <Badge tone="success">Activo</Badge>
                    ) : (
                      <Badge tone="muted">Inactivo</Badge>
                    )}
                    <span className="text-xs text-slate-500">
                      Creado {formatDate(project.createdAt)}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEdit(project)}
                    aria-label={`Editar ${project.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleActive(project)}
                    aria-label={
                      project.active
                        ? `Desactivar ${project.name}`
                        : `Activar ${project.name}`
                    }
                  >
                    {project.active ? (
                      <Square className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => setProjectToDelete(project)}
                    aria-label={`Eliminar ${project.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </>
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
              {projectToDelete.active
                ? ''
                : ' Ya estaba desactivado.'}
            </>
          ) : undefined
        }
        confirmLabel="Eliminar"
        danger
        onConfirm={handleDelete}
        onCancel={() => setProjectToDelete(null)}
      />
    </div>
  );
}