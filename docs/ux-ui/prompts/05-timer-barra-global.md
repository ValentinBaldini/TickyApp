# 05 — Barra global del timer

```text
Conectá el dominio/persistencia aprobado del timer con una barra visible en todas las rutas. Revisá primero el proveedor/hook existente y el layout de Ticky; no dupliques lógica de tiempo en páginas.

La barra debe mostrar ticket, proyecto, estado y tiempo `HH:MM:SS`; ofrecer Pausar/Reanudar y Detener según estado. Debe recalcular desde timestamps persistidos al montar, volver de segundo plano y tras una pausa; un intervalo solo puede refrescar la presentación. Mantén controles con nombres accesibles y buen contraste en claro/oscuro.

Manejá loading, ausencia de sesión, error de persistencia y ticket desactivado o inexistente. La barra no debe tapar contenido ni controles móviles: usa una ubicación fija reservada por el layout y considera safe-area/scroll. La confirmación de cambio de timer y el borrador al detener se resolverán en tareas posteriores.

No simules guardado ni crees aún una carga de horas. Añadí las pruebas de interfaz o servicio necesarias para estados clave y verificá build/lint.
```
