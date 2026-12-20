# 09 — Pantalla Cargas

```text
Rediseñá `src/pages/TimeEntries/` para que registrar una carga diaria sea compacto y claro, respetando los modelos y servicios actuales.

Organizá el formulario en una fila cuando el ancho lo permita y apilado en móvil. Poné tarifa USD/hora en una sección de opciones secundaria, con el comportamiento actual preservado. Plegá filtros avanzados con un control accesible e indicador de filtros activos. Agrupá el historial por fecha con subtotal legible, por ejemplo “Lunes 15 · 6 h 30 min”; conserva búsqueda, orden, paginación, filtros, exportación, edición, borrado y validaciones actuales.

Si todavía no hay tickets, incluye un enlace directo “Crear ticket” y conserva el flujo necesario de proyectos. El CTA de timer debe usar el estado compartido, sin duplicar implementación.

No cambies contratos de datos ni cálculos. Comprueba flujos de lista vacía, filtros, edición, mes cerrado, tema oscuro y responsive. Añade pruebas solo para comportamiento que cambie y ejecuta build/lint.
```
