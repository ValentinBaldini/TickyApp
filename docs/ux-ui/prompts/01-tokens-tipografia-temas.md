# 01 — Tokens, tipografía y temas

```text
Implementá la base visual de Ticky según docs/ux-ui/README.md. Limitá este cambio a tokens CSS, tipografía y soporte de temas; no rediseñes todavía las pantallas.

Inspeccioná Tailwind 4 y src/index.css antes de elegir la integración. Definí tokens semánticos para lienzo, superficie, texto, texto secundario, borde, marca coral (#FF6B35), acento activo teal (#287D78), estados, foco y sombras. Creá variantes clara y oscura con contraste legible. Incluí escala de radios de 16–20 px y contorno de 1.5 px.

Usá Space Grotesk para títulos, Inter para cuerpo y JetBrains Mono para horas/importes. Empaquetá las fuentes localmente; no agregues una petición a CDN en runtime. Si la licencia o la forma de incluirlas requiere una dependencia o descarga de origen incierto, detenete y presenta opciones.

Implementá la infraestructura de tema para `light` y `dark`, respetando `prefers-color-scheme` como valor inicial y permitiendo guardar una preferencia explícita de interfaz localmente. Evitá flash de tema incorrecto al arrancar. Todavía no agregues el selector de tema a Configuración; eso pertenece a la tarea 12.

No cambies modelos de negocio, datos ni estilos de cada pantalla. Verificá que ambos temas se puedan activar y que el build/lint disponible pase. Entregá los tokens y el mecanismo de cambio para usarlos en las siguientes tareas.
```
