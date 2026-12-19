import { z } from 'zod';

export const projectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'El nombre es obligatorio')
    .max(80, 'Máximo 80 caracteres'),
});

export type ProjectFormValues = z.infer<typeof projectSchema>;