export const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export function formatDate(iso: string): string {
  const options = {
    day: '2-digit' as const,
    month: '2-digit' as const,
    year: 'numeric' as const,
  };
  // Las fechas de trabajo (YYYY-MM-DD) deben parsearse en hora local,
  // nunca como UTC, para evitar corrimientos de día.
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [year, month, day] = iso.split('-').map(Number);
    return new Date(year, month - 1, day).toLocaleDateString('es-AR', options);
  }
  return new Date(iso).toLocaleDateString('es-AR', options);
}

export function todayISO(): string {
  return localDateISO(new Date());
}

export function localDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
