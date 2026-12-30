import { z } from 'zod';
import { PROJECT_COLORS } from '../constants/projectColors.ts';

export const projectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'El nombre es obligatorio')
    .max(80, 'Máximo 80 caracteres'),
  color: z.enum(PROJECT_COLORS),
});

export type ProjectFormValues = z.infer<typeof projectSchema>;
