import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PROJECT_COLORS, PROJECT_COLOR_NAMES } from '../../constants/projectColors';
import { projectSchema, type ProjectFormValues } from '../../schemas/project.schema';
import { createProject, updateProject } from '../../db/database';
import type { Project } from '../../types/project';
import { getProjectColor } from '../../utils/ticketPresentation';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';

function uniqueName(value: string, id: string | undefined, projects: Project[]) {
  const name = value.trim().toLowerCase();
  const exists = projects.some(
    (project) => project.id !== id && project.name.trim().toLowerCase() === name,
  );
  return exists ? 'Ya existe un proyecto con ese nombre' : true;
}

export function ProjectFormModal({
  open,
  editing,
  projects,
  onClose,
}: {
  open: boolean;
  editing: Project | null;
  projects: Project[];
  onClose: () => void;
}) {
  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: { name: '', color: PROJECT_COLORS[0] },
  });
  const selectedColor = useWatch({ control: form.control, name: 'color' }) ?? PROJECT_COLORS[0];

  useEffect(() => {
    if (open) {
      const usedColors = new Set(projects.map((project) => getProjectColor(project.id, project.color)));
      const suggestedColor = PROJECT_COLORS.find((color) => !usedColors.has(color))
        ?? PROJECT_COLORS[projects.length % PROJECT_COLORS.length];
      form.reset({
        name: editing?.name ?? '',
        color: editing ? getProjectColor(editing.id, editing.color) : suggestedColor,
      });
    }
  }, [open, editing, projects, form]);

  const onSubmit = async (values: ProjectFormValues) => {
    try {
      if (editing) {
        const originalColor = getProjectColor(editing.id, editing.color);
        await updateProject(editing.id, {
          name: values.name,
          ...(values.color !== originalColor ? { color: values.color } : {}),
        });
      } else {
        await createProject({ name: values.name, color: values.color });
      }
      onClose();
    } catch {
      form.setError('root', {
        message: 'No se pudo guardar el proyecto. Intentá de nuevo.',
      });
    }
  };

  return (
    <Modal open={open} title={editing ? 'Editar proyecto' : 'Nuevo proyecto'} onClose={onClose}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <Field label="Nombre" error={form.formState.errors.name}>
          <Input
            placeholder="Ej: LITDATA"
            autoFocus
            {...form.register('name', {
              validate: (value) => uniqueName(value, editing?.id, projects),
            })}
          />
        </Field>

        <fieldset>
          <legend className="text-sm font-medium text-ink">Color del proyecto</legend>
          <div className="mt-2 grid grid-cols-5 gap-2">
            {PROJECT_COLORS.map((color) => (
              <label key={color} className="cursor-pointer" title={PROJECT_COLOR_NAMES[color]}>
                <input
                  type="radio"
                  value={color}
                  className="peer sr-only"
                  {...form.register('color')}
                />
                <span className="flex min-h-12 items-center justify-center rounded-control border-outline border-stroke bg-surface transition-colors peer-checked:border-ink peer-checked:bg-surface-raised peer-checked:ring-2 peer-checked:ring-focus peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus">
                  <span className="size-7 rounded-full border border-ink/10" style={{ backgroundColor: color }} aria-hidden="true" />
                  <span className="sr-only">{PROJECT_COLOR_NAMES[color]}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-muted">
            {PROJECT_COLOR_NAMES[selectedColor]} · Identifica al proyecto y a sus tickets.
          </p>
          {form.formState.errors.color && (
            <p className="mt-1 text-xs text-danger">{form.formState.errors.color.message}</p>
          )}
        </fieldset>

        {form.formState.errors.root ? (
          <p className="text-sm text-danger">
            {form.formState.errors.root.message}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            Guardar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
