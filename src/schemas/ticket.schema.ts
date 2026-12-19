import { z } from 'zod';

export const ticketSchema = z.object({
  projectId: z.string().min(1, 'El proyecto es obligatorio'),
  code: z
    .string()
    .trim()
    .min(1, 'El código es obligatorio')
    .max(20, 'Máximo 20 caracteres'),
  title: z
    .string()
    .trim()
    .min(1, 'El título es obligatorio')
    .max(160, 'Máximo 160 caracteres'),
});

export type TicketFormValues = z.infer<typeof ticketSchema>;