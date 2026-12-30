import { useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  timeEntrySchema,
  type TimeEntryFormValues,
} from '../../schemas/timeEntry.schema';
import { createTimeEntry, updateTimeEntry } from '../../db/database';
import type { Project } from '../../types/project';
import type { Ticket } from '../../types/ticket';
import type { TimeEntry } from '../../types/timeEntry';
import type { MonthlyClosure } from '../../types/monthlyClosure';
import { todayISO } from '../../utils/dates';
import { collator } from '../../utils/collator';
import { formatDuration, parseDurationToHours } from '../../utils/duration';
import {
  getOpenAccountingMonth,
  isDateInClosedMonth,
  moveDateToMonth,
  ticketBelongsToClosedMonth,
} from '../../utils/monthlyClosures';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';

export function TimeEntryForm({
  editing,
  projects,
  tickets,
  entries,
  defaultHourlyRate,
  closures,
  onDone,
}: {
  editing: TimeEntry | null;
  projects: Project[];
  tickets: Ticket[];
  entries: TimeEntry[];
  defaultHourlyRate: number;
  closures: MonthlyClosure[];
  onDone: () => void;
}) {
  const [rateOptionsOpen, setRateOptionsOpen] = useState(false);
  const editingProjectId = useMemo(() => {
    if (!editing) return undefined;
    return tickets.find((ticket) => ticket.id === editing.ticketId)?.projectId;
  }, [editing, tickets]);

  const projectOptions = useMemo(() => {
    const list = projects.filter((project) => project.active);
    return [...list].sort((a, b) => collator.compare(a.name, b.name));
  }, [projects]);

  const accountingMonth = useMemo(
    () => getOpenAccountingMonth(todayISO(), entries, closures),
    [entries, closures],
  );

  const form = useForm<TimeEntryFormValues>({
    resolver: zodResolver(timeEntrySchema),
    defaultValues: {
      date: editing?.date ?? moveDateToMonth(
        todayISO(),
        accountingMonth.year,
        accountingMonth.month,
      ),
      projectId: editing ? (editingProjectId ?? '') : (projectOptions[0]?.id ?? ''),
      ticketId: editing?.ticketId ?? '',
      hours: editing ? formatDuration(editing.hours) : '',
      hourlyRate: editing
        ? String(editing.hourlyRate)
        : defaultHourlyRate > 0
          ? String(defaultHourlyRate)
          : '',
      description: editing?.description ?? '',
    },
  });

  const projectId = useWatch({ control: form.control, name: 'projectId' });
  const date = useWatch({ control: form.control, name: 'date' }) ?? '';
  const monthIsClosed = isDateInClosedMonth(date, closures);
  const accountingDate = editing
    ? date
    : moveDateToMonth(date, accountingMonth.year, accountingMonth.month);
  const dateWillBeAdjusted = !editing && date !== accountingDate;

  const availableTickets = useMemo(() => {
    const byProject = tickets.filter(
      (ticket) =>
        ticket.projectId === projectId &&
        !ticketBelongsToClosedMonth(ticket, entries, closures),
    );
    const list = byProject.filter((ticket) => ticket.active);
    const selectedId = editing?.ticketId;
    if (selectedId && !list.some((ticket) => ticket.id === selectedId)) {
      const selected = byProject.find((ticket) => ticket.id === selectedId);
      if (selected) list.push(selected);
    }
    return [...list].sort((a, b) => collator.compare(a.code, b.code));
  }, [tickets, projectId, editing, entries, closures]);

  useEffect(() => {
    const current = form.getValues('ticketId');
    const valid = availableTickets.some((ticket) => ticket.id === current);
    if (!valid) {
      form.setValue('ticketId', availableTickets[0]?.id ?? '');
    }
  }, [availableTickets, form]);

  const showRateOptions = rateOptionsOpen || Boolean(form.formState.errors.hourlyRate);

  const onSubmit = async (values: TimeEntryFormValues) => {
    if (editing && monthIsClosed) {
      form.setError('root', {
        message: 'El mes de esta carga está cerrado. Reabrilo desde el Dashboard para modificarlo.',
      });
      return;
    }
    const hours = parseDurationToHours(values.hours);
    if (hours === null || hours <= 0) {
      form.setError('hours', {
        message: 'Usá un formato como 1h 30m o 45m',
      });
      return;
    }
    const payload = {
      ticketId: values.ticketId,
      date: editing ? values.date : moveDateToMonth(
        values.date,
        accountingMonth.year,
        accountingMonth.month,
      ),
      hours,
      hourlyRate: Number(values.hourlyRate),
      description: values.description || undefined,
    };
    try {
      if (editing) {
        await updateTimeEntry(editing.id, payload);
        onDone();
      } else {
        await createTimeEntry(payload);
        form.setValue('hours', '');
        form.setValue('description', '');
      }
    } catch {
      form.setError('root', {
        message: 'No se pudo guardar la carga. Intentá de nuevo.',
      });
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-[repeat(16,minmax(0,1fr))] 2xl:items-end">
        <div className="sm:col-span-2 2xl:col-span-3">
          <Field label="Proyecto" error={form.formState.errors.projectId}>
            <Select {...form.register('projectId')}>
              {projectOptions.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="sm:col-span-2 2xl:col-span-4">
          <Field label="Ticket" error={form.formState.errors.ticketId}>
            <Select {...form.register('ticketId')}>
              {availableTickets.length === 0 ? (
                <option value="">Sin tickets disponibles</option>
              ) : null}
              {availableTickets.map((ticket) => (
                <option key={ticket.id} value={ticket.id}>
                  {ticket.code} — {ticket.title}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="2xl:col-span-2">
          <Field label="Fecha" error={form.formState.errors.date}>
            <Input type="date" {...form.register('date')} />
          </Field>
        </div>

        <div className="2xl:col-span-2">
          <Field label="Duración" error={form.formState.errors.hours}>
            <Input
              type="text"
              inputMode="text"
              placeholder="Ej: 1h 30m"
              autoComplete="off"
              spellCheck={false}
              autoFocus
              {...form.register('hours')}
            />
          </Field>
        </div>

        <div className="sm:col-span-2 2xl:col-span-3">
          <Field label="Descripción" error={form.formState.errors.description}>
            <Input placeholder="Opcional" {...form.register('description')} />
          </Field>
        </div>

        <div className="flex items-end sm:col-span-2 2xl:col-span-2">
          <Button
            type="submit"
            disabled={form.formState.isSubmitting || Boolean(editing && monthIsClosed)}
            className="w-full"
          >
            {editing ? 'Guardar cambios' : 'Registrar horas'}
          </Button>
        </div>
      </div>

      <div className="border-t border-stroke pt-2">
        <button
          type="button"
          aria-expanded={showRateOptions}
          onClick={() => setRateOptionsOpen((open) => !open)}
          className="flex min-h-10 items-center gap-2 rounded-control px-2 text-sm font-medium text-ink-muted hover:bg-surface-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
        >
          <SlidersHorizontal aria-hidden="true" className="size-4" />
          Opciones de tarifa
          <span className="text-xs">USD/hora</span>
          <ChevronDown aria-hidden="true" className={`size-4 transition-transform ${showRateOptions ? 'rotate-180' : ''}`} />
        </button>
        {showRateOptions ? (
          <div className="mt-2 max-w-xs">
            <Field label="Tarifa USD/hora" error={form.formState.errors.hourlyRate}>
              <Input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                placeholder="Ej: 4.50"
                {...form.register('hourlyRate')}
              />
            </Field>
            <p className="mt-1 text-xs text-ink-muted">Si hay una tarifa predeterminada, se completa automáticamente. El valor se guarda en esta carga.</p>
          </div>
        ) : null}
      </div>

      {editing && monthIsClosed ? (
        <p className="text-sm font-medium text-warning">
          El mes seleccionado está cerrado. Reabrilo desde el Dashboard para guardar cambios.
        </p>
      ) : null}

      {dateWillBeAdjusted ? (
        <p className="text-sm font-medium text-info">
          La carga se guardará en la fecha {accountingDate}, dentro del mes abierto vigente.
        </p>
      ) : null}

      {form.formState.errors.root ? (
        <p className="text-sm text-danger">{form.formState.errors.root.message}</p>
      ) : null}
    </form>
  );
}
