/**
 * Punto estable para montar la barra global del timer (tarea 05), por encima
 * del contenido de la ruta. Se reserva el alto sin mostrar datos ni controles.
 */
export function GlobalTimerSlot() {
  return (
    <div
      className="mx-auto min-h-[4.5rem] w-full max-w-6xl px-4 sm:min-h-20 sm:px-6 lg:px-8"
      data-global-timer-slot
    />
  );
}
