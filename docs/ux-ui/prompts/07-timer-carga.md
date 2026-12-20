# 07 — Guardar una carga desde el timer

```text
Conectá Detener con el flujo de cargas. Al detener, convierte la sesión en un borrador persistido con ticket, proyecto, duración y tarifa según las reglas contables ya elegidas. Muestra un formulario pequeño para editar la descripción y confirmar el guardado; la persona debe poder descartar explícitamente el borrador. Si cierra la app antes de confirmar, recupera el borrador al volver y evita crear una segunda carga.

Reutilizá `createTimeEntry` o la abstracción de dominio equivalente; respeta validaciones, tarifa por registro, fecha contable, mes cerrado y cualquier conversión definida. Define qué sucede si el mes está cerrado o el ticket se desactiva mientras el timer corría; presenta el problema de forma recuperable y no pierdas la sesión. No redondees ni cambies el valor monetario de forma implícita.

Actualizá backup/importación solo si la decisión aprobada incluye borradores. Mantén compatibilidad con backups existentes. Añadí pruebas de guardado, recuperación, descarte, duración mínima y fallo contable; verifica build/lint.
```
