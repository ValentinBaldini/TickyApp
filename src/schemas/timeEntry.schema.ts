import { z } from 'zod';
import { parseDurationToHours } from '../utils/duration';

const hoursSchema = z
  .string()
  .min(1, 'Ingresá la duración trabajada')
  .superRefine((value, context) => {
    const hours = parseDurationToHours(value);
    if (hours === null) {
      context.addIssue({
        code: 'custom',
        message: 'Usá un formato como 1h 30m o 45m',
      });
    } else if (hours <= 0) {
      context.addIssue({
        code: 'custom',
        message: 'La duración debe ser mayor a 0',
      });
    }
  });

const hourlyRateSchema = z
  .string()
  .min(1, 'Ingresá la tarifa USD por hora')
  .refine((value) => !Number.isNaN(Number(value)), 'Ingresá un número válido')
  .refine((value) => Number(value) >= 0, 'La tarifa debe ser mayor o igual a 0');

export const timeEntrySchema = z.object({
  date: z.string().min(1, 'La fecha es obligatoria'),
  projectId: z.string().min(1, 'El proyecto es obligatorio'),
  ticketId: z.string().min(1, 'El ticket es obligatorio'),
  hours: hoursSchema,
  hourlyRate: hourlyRateSchema,
  description: z.string().trim().max(500, 'Máximo 500 caracteres'),
});

export type TimeEntryFormValues = z.infer<typeof timeEntrySchema>;
