import { z } from 'zod';

export const settingsSchema = z.object({
  defaultHourlyRate: z
    .string()
    .min(1, 'Ingresá la tarifa USD por hora')
    .refine((value) => !Number.isNaN(Number(value)), 'Ingresá un número válido')
    .refine((value) => Number(value) >= 0, 'La tarifa debe ser mayor o igual a 0'),
  dailyTargetHours: z
    .string()
    .min(1, 'Ingresá la meta diaria de horas')
    .refine((value) => Number(value) > 0, 'La meta debe ser mayor a 0'),
});

export type SettingsFormValues = z.infer<typeof settingsSchema>;
