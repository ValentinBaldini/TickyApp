import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { projectSchema, type ProjectFormValues } from '../../schemas/project.schema';
import { createProject, updateProject } from '../../db/database';
import type { Project } from '../../types/project';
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
    defaultValues: { name: '' },
  });

  useEffect(() => {
    if (open) {
      form.reset({ name: editing?.name ?? '' });
    }
  }, [open, editing, form]);

  const onSubmit = async (values: ProjectFormValues) => {
    try {
      if (editing) {
        await updateProject(editing.id, { name: values.name });
      } else {
        await createProject({ name: values.name });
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

        {form.formState.errors.root ? (
          <p className="text-sm text-red-600">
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