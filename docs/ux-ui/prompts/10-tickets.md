# 10 — Pantalla Tickets

```text
Rediseñá `src/pages/Tickets/` para que sea rápida de escanear y permita iniciar el timer desde el ticket sin navegar a otra pantalla.

Muestra el proyecto asociado como chip de color con texto legible. Asigna el color de forma determinista desde el ID usando una paleta de 8–10 tonos accesibles; no añadas un campo de color persistido en Project sin consultar primero. Añade horas acumuladas por ticket usando los registros existentes y respeta filtros/estado activo.

Cada ticket tiene una acción ▶ claramente etiquetada para iniciar el timer compartido. Las acciones de editar/desactivar/eliminar usan iconos y nombres accesibles; borrar conserva la confirmación actual y las reglas de soft-delete cuando hay cargas. Mantén paginación y estado vacío, incluidos enlaces para crear ticket/proyecto.

No cambies el modelo de ticket ni elimines datos. Prueba el cálculo de horas, acción timer, confirmación y layout responsive; verifica tema oscuro y build/lint.
```
