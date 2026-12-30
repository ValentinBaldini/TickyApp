export const PROJECT_COLORS = [
  '#FF6B35',
  '#F4B942',
  '#86B89A',
  '#5BA89B',
  '#74A9CF',
  '#687FBD',
  '#9A83C5',
  '#B079A0',
  '#D88692',
  '#C97A55',
] as const;

export type ProjectColor = (typeof PROJECT_COLORS)[number];

export const PROJECT_COLOR_NAMES: Record<ProjectColor, string> = {
  '#FF6B35': 'Naranja',
  '#F4B942': 'Ámbar',
  '#86B89A': 'Verde salvia',
  '#5BA89B': 'Verde agua',
  '#74A9CF': 'Azul claro',
  '#687FBD': 'Azul índigo',
  '#9A83C5': 'Violeta',
  '#B079A0': 'Malva',
  '#D88692': 'Rosa',
  '#C97A55': 'Terracota',
};

export function isProjectColor(value: unknown): value is ProjectColor {
  return typeof value === 'string' && PROJECT_COLORS.some((color) => color === value);
}
