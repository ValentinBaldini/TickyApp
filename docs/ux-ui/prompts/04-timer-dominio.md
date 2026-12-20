# 04 — Dominio y persistencia del timer

```text
Diseñá e implementá únicamente el dominio/persistencia del timer de Ticky, sin agregar aún la barra visual. Inspeccioná el modelo TimeEntry, Dexie, migraciones, backups y reglas de mes cerrado.

El timer debe sobrevivir a cerrar y volver a abrir la app, y debe existir como máximo una sesión activa. Modelá el tiempo usando timestamps persistidos y tiempo acumulado de segmentos pausados; nunca dependas de sumar segundos en memoria. Una sesión debe identificar ticket y proyecto, estado running/paused/stopped-draft, hora inicial, segmento actual si corre y duración acumulada. Evitá duplicados ante doble clic o reinicio.

Antes de tocar el esquema, la carga o el backup, presenta opciones para las decisiones contables descritas en docs/ux-ui/README.md: precisión de horas, momento de captura de tarifa y fecha de la carga. Esperá mi elección si no está confirmada; podés avanzar con tipos/helpers puros que no fijen esas decisiones.

Usá una migración Dexie incremental y conserva íntegra la base `control-horas`. Si el timer pendiente va a incluirse en backups, explica el efecto y actualiza exportación/importación con compatibilidad para backups antiguos; no exportes una sesión activa de forma que se reanude accidentalmente en otro equipo sin explicarlo.

Separá operaciones en un servicio tipado: iniciar, pausar, reanudar, detener a borrador, descartar borrador, recuperar estado y calcular duración actual a partir de timestamps. Protegé transiciones inválidas y errores de escritura. Añadí pruebas focalizadas para transiciones, reinicio, pausa y doble inicio. No implementes componentes React en esta tarea.
```
