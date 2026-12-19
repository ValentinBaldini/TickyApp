import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ticketSchema, type TicketFormValues } from '../../schemas/ticket.schema';
import { createTicket, updateTicket } from '../../db/database';
import type { Project } from '../../types/project';
import type { Ticket } from '../../types/ticket';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { collator } from '../../utils/collator';

export function TicketFormModal({
  open,
  editing,
  projects,
  tickets,
  onClose,
}: {
  open: boolean;
  editing: Ticket | null;
  projects: Project[];
  tickets: Ticket[];
  onClose: () => void;
}) {
  const form = useForm<TicketFormValues>({
    resolver: zodResolver(ticketSchema),
    defaultValues: { projectId: '', code: '', title: '' },
  });

  const sortedProjects = useMemo(
    () => projects
      .filter((project) => project.active)
      .sort((a, b) => collator.compare(a.name, b.name)),
    [projects],
  );

  useEffect(() => {
    if (open) {
      form.reset({
        projectId: editing?.projectId ?? sortedProjects[0]?.id ?? '',
        code: editing?.code ?? '',
        title: editing?.title ?? '',
      });
    }
  }, [open, editing, sortedProjects, form]);

  const onSubmit = async (values: TicketFormValues) => {
    try {
      if (editing) {
        await updateTicket(editing.id, values);
      } else {
        await createTicket(values);
      }
      onClose();
    } catch {
      form.setError('root', {
        message: 'No se pudo guardar el ticket. Intentá de nuevo.',
      });
    }
  };

  return (
    <Modal open={open} title={editing ? 'Editar ticket' : 'Nuevo ticket'} onClose={onClose}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <Field label="Proyecto" error={form.formState.errors.projectId}>
          <Select {...form.register('projectId')}>
            {sortedProjects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Código" error={form.formState.errors.code}>
          <Input
            placeholder="Ej: 01.4"
            autoFocus
            {...form.register('code', {
              validate: (value) => {
                const projectId = form.getValues('projectId');
                const code = value.trim().toUpperCase();
                const exists = tickets.some(
                  (ticket) =>
                    ticket.id !== editing?.id &&
                    ticket.projectId === projectId &&
                    ticket.code.toUpperCase() === code,
                );
                return exists
                  ? 'Ya existe un ticket con ese código en el proyecto'
                  : true;
              },
            })}
          />
        </Field>

        <Field label="Título" error={form.formState.errors.title}>
          <Input
            placeholder="Ej: Editar y eliminar categorías"
            {...form.register('title')}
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
