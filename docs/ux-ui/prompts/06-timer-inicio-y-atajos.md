# 06 — Inicio, cambio y accesos rápidos

```text
Implementá los puntos de inicio del timer de Ticky usando exclusivamente el servicio compartido ya implementado.

Agregá un botón grande para iniciar desde Dashboard y Cargas, y un botón de inicio en cada fila de Tickets que seleccione ese ticket y su proyecto. Si hay un timer activo y la persona intenta iniciar otro, mostrale una confirmación de cambio. Antes de programar la transición, confirma la decisión pendiente de docs/ux-ui/README.md: detener el actual a borrador, conservar la solicitud del siguiente e iniciarlo cuando el borrador se haya guardado/descartado, u otra opción elegida. No pauses un timer de forma silenciosa ni pierdas tiempo acumulado. No permitas timers duplicados por eventos concurrentes.

Agregá un atajo simple `T` para iniciar/detener cuando sea seguro: ignorá inputs, textareas, selects, elementos editables y diálogos abiertos; anuncia el atajo en la interfaz y permite desactivarlo si entra en conflicto con accesibilidad. Actualizá el título del documento con `▶ HH:MM · Ticky` mientras corre y restáuralo al pausar/detener/desmontar.

Al superar el umbral acordado, muestra un aviso discreto de timer largo que permita volver al timer; no detengas ni alteres tiempo automáticamente. Si el umbral no está definido, elegí 8 horas como advertencia no invasiva y documentalo.

No implementes todavía guardar la carga tras detener; eso va en la tarea 07. Añadí pruebas para el atajo, confirmación y título.
```
