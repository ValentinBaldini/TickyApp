# Contexto base para iniciar una conversación de implementación

Copiar este prompt al comenzar una conversación nueva. Después, enviar un único prompt de `prompts/` por vez.

```text
Vamos a renovar la experiencia de Ticky por tareas pequeñas. Antes de editar, inspeccioná el repositorio, sus instrucciones, el estado de Git y los componentes existentes. Seguí docs/ux-ui/README.md como brief visual y de arquitectura.

Dirección visual: fondo crema #FBF8F3, texto tinta #1B1B2F, coral #FF6B35 como único color de marca y teal #287D78 para timer/actividad. Neo-brutalismo suave, radios 16–20 px, contornos de 1.5 px y sombras suaves. Space Grotesk para títulos, Inter para texto y JetBrains Mono para números; fuentes locales empaquetadas, sin CDN en runtime. Diseñar claro y oscuro desde el comienzo. Ticky es una mascota reloj/tilde amable, útil y discreta.

Arquitectura actual: React + TypeScript + Vite 8 + Tailwind 4 + Tauri 2; Dexie/IndexedDB local; no backend. Reutilizar src/components/ui, src/components/layout, src/pages, src/hooks, src/db y la lógica existente. No reemplazar el stack ni añadir dependencias de gráficos sin necesidad. Reutilizar BarChart/MonthlyCalendar. Las preferencias visuales pueden ir en localStorage; los datos de negocio permanecen en Dexie.

Compatibilidad: conservar la base IndexedDB `control-horas`, cargas existentes, backup JSON, tarifas por carga y reglas de cierres mensuales. Antes de cambiar modelos, datos, contratos o comportamiento contable, identificar efectos y presentar opciones con impacto; esperar mi elección si falta una decisión. Nunca asumir que un cambio local del modelo queda cubierto por el backup: actualizar y validar importación/exportación.

Trabajá solo en el alcance del prompt que te envíe. No implementes tareas futuras, no publiques ni despliegues. Al terminar, revisá el diff, ejecutá las comprobaciones proporcionadas al cambio y reportá qué quedó implementado, qué se verificó y qué sigue pendiente.
```
