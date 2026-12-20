# Plan de renovación UX/UI de Ticky

Este directorio contiene prompts independientes para ejecutar el rediseño por etapas y revisar cada cambio antes de continuar.

## Dirección acordada

- **Marca:** Ticky, “el compañero del reloj”.
- **Color principal:** coral `#FF6B35`. No combinarlo con el lima como segundo color de marca.
- **Acento de timer/actividad:** teal `#287D78`, con un tono más luminoso en modo oscuro. Se usa para indicar actividad, no como segundo color de marca.
- **Superficie clara:** crema `#FBF8F3`.
- **Texto:** tinta azulada `#1B1B2F`.
- **Tipografía:** Space Grotesk para títulos, Inter para texto y JetBrains Mono para duraciones y valores numéricos. Las fuentes deben quedar empaquetadas localmente, sin depender de una CDN al ejecutar la app.
- **Estilo:** neo-brutalismo suave; radios de 16–20 px, contornos de 1.5 px y sombras cortas y suaves.
- **Gráficos:** reutilizar `src/components/charts/BarChart.tsx` y los componentes de dashboard existentes. No añadir una librería de gráficos mientras las vistas requeridas se resuelvan con gráficos sencillos.
- **Colores de proyecto:** asignación determinista desde una paleta accesible de 10 acentos (`#FF6B35`, `#F4B942`, `#86B89A`, `#5BA89B`, `#74A9CF`, `#687FBD`, `#9A83C5`, `#B079A0`, `#D88692`, `#C97A55`), derivada del ID del proyecto. Usar el color como acento/dot con fondos tintados y texto semántico para mantener contraste; no requiere ampliar el esquema persistido.
- **Tema oscuro:** soportarlo desde la primera etapa con los mismos tokens semánticos. La preferencia de apariencia es una preferencia de interfaz y puede persistirse en `localStorage`; los datos de negocio siguen en Dexie/IndexedDB.

## Contexto del repositorio

El frontend usa React, TypeScript, Vite 8, Tailwind CSS 4 y Tauri 2. La persistencia está en Dexie/IndexedDB (`src/db/database.ts`); no hay backend. Las pantallas existentes están en `src/pages/`, los componentes compartidos en `src/components/ui/` y el layout en `src/components/layout/AppLayout.tsx`. Ya existen `Button`, `Input`, `Select`, `Card`, `Badge`, `Modal`, `ConfirmDialog`, `BarChart` y `MonthlyCalendar`. No hay Recharts ni Chart.js.

La base actual es `control-horas`; debe conservarse para no perder los datos instalados. `Settings` ya contempla `dailyTargetHours`. Las cargas guardan horas decimales y tarifa por registro, y existe lógica de cierres contables mensuales que debe respetarse al crear cargas con el timer. El backup JSON también es parte del contrato actual.

## Cómo usar los prompts

1. Pegá `00-contexto.md` al iniciar una conversación nueva de implementación.
2. Ejecutá un prompt de `prompts/` por vez, en el orden indicado.
3. Revisá el diff y el resultado visual/funcional antes de pegar el siguiente prompt.
4. Si un prompt encuentra una decisión bloqueante, debe presentar opciones e impacto y esperar la elección antes de modificar la parte afectada.

Los prompts piden cambios pequeños, reutilización de la arquitectura existente, compatibilidad con los datos actuales y comprobaciones proporcionales. No incluyen publicación ni despliegue.

## Orden de tareas

| Orden | Prompt | Resultado |
|---|---|---|
| 1 | [01 — Tokens, tipografía y temas](prompts/01-tokens-tipografia-temas.md) | Sistema visual claro/oscuro y fuentes locales |
| 2 | [02 — Componentes base](prompts/02-componentes-base.md) | Botón, controles, tarjeta, estados, tabla, modal y toast coherentes |
| 3 | [03 — Layout y mascota](prompts/03-layout-y-mascota.md) | Navegación responsive y presencia de Ticky |
| 4 | [04 — Dominio y persistencia del timer](prompts/04-timer-dominio.md) | Timer recuperable y un solo timer activo |
| 5 | [05 — Barra global del timer](prompts/05-timer-barra-global.md) | Timer visible y controlable en todas las pantallas |
| 6 | [06 — Inicio, cambio y accesos rápidos](prompts/06-timer-inicio-y-atajos.md) | Inicio contextual, confirmación de cambio, título y avisos |
| 7 | [07 — Guardar una carga desde el timer](prompts/07-timer-carga.md) | Borrador de carga revisable y guardado compatible |
| 8 | [08 — Dashboard “Hoy”](prompts/08-dashboard-hoy.md) | Meta diaria, resumen y actividad mensual |
| 9 | [09 — Cargas](prompts/09-cargas.md) | Registro compacto, filtros plegables e historial diario |
| 10 | [10 — Tickets](prompts/10-tickets.md) | Chips de proyecto, acumulados y acción de timer |
| 11 | [11 — Proyectos](prompts/11-proyectos.md) | Tarjetas con actividad, horas y USD del mes |
| 12 | [12 — Configuración, temas y microcopy](prompts/12-configuracion-y-tono.md) | Ajustes simples, tema, mensajes y estados de Ticky |
| 13 | [13 — Integración y QA visual](prompts/13-integracion-y-qa.md) | Revisión responsive, accesibilidad y consistencia final |

## Decisiones que deben cerrarse antes del timer

El timer transforma tiempo transcurrido en una carga persistida. Antes de la tarea 04/07 hay que acordar estas reglas porque cambian datos contables:

1. **Precisión de horas:** recomiendo guardar la duración exacta en minutos como `minutos / 60` (sin redondear a centésimas); mostrarla en `HH:MM:SS` mientras corre y como `H h MM min` en el borrador.
2. **Tarifa por hora:** recomiendo capturar una copia de la tarifa vigente al iniciar el timer, para que cambiar la tarifa global mientras se trabaja no altere el valor de esa sesión.
3. **Fecha contable:** recomiendo asignar la fecha local del momento de detenerlo y pasar la carga por las validaciones y reglas de mes cerrado existentes.
4. **Cambio de timer activo:** recomiendo pedir confirmación, detener la sesión actual como borrador y arrancar el nuevo timer solo después de guardar o descartar ese borrador. Así nunca se superponen timers ni se pierde trabajo; requiere elegir cómo conservar el inicio solicitado mientras se resuelve la carga pendiente.

Las recomendaciones no son requisitos confirmados. Si se va a implementar el timer, confirmar o cambiar estas cuatro reglas antes de modificar modelos, servicios o backups. La opción de cambio debe preservar tanto el timer detenido como la intención de iniciar el siguiente.
