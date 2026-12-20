# 12 — Configuración, tema y tono de Ticky

```text
Termina la experiencia de Configuración y conecta la mascota/microcopy de Ticky con estados reales, usando preferencias de interfaz separadas de los datos de negocio.

Mantén `src/pages/Settings/` simple, centrada y compacta. Añade un selector claro/oscuro/sistema que use el mecanismo de tema existente y guarde solo esa preferencia de UI en localStorage. Conserva tarifa, meta diaria, exportación/importación de backups y sus validaciones. Sustituye mensajes de éxito/error que queden por Toast accesible, sin perder errores útiles.

Conecta la mascota a `idle` cuando hoy no hay horas, `running` con timer activo y `goal-reached` cuando se cumple la meta diaria. Los mensajes son breves, amables y nunca culpan a la persona; respetan `prefers-reduced-motion` y no comunican estado solo con animación/color.

No cambies datos de proyecto/tickets/cargas para preferencias visuales. Comprueba persistencia de tema tras reinicio, backup antiguo, timer activo, lector de pantalla y build/lint.
```
