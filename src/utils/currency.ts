export { formatDuration as formatHours } from './duration';

export function formatUsd(value: number): string {
  const fixed = Number.isInteger(value) ? value : Number(value.toFixed(2));
  return `USD ${fixed}`;
}
