# 02 — Componentes base

```text
Actualizá los componentes compartidos existentes para usar los tokens claros/oscuros de Ticky. Trabajá solo en componentes base, sin rediseñar las páginas completas.

Revisá y extendé Button, Input, Select, Card, Badge, Modal y ConfirmDialog en `src/components/ui/`. Conservá sus APIs públicas cuando sea posible. Añadí estados accesibles de foco, hover, disabled y error; contornos de 1.5 px, radios 16–20 px y sombras suaves. Define estilos semánticos para chips/estados de proyecto y timer. Asegurá que tablas HTML existentes puedan usar tokens de cabecera, filas, hover y bordes sin cambiar su semántica.

Además de los estilos de tabla semánticos, crea una pequeña familia reutilizable de primitives `Table`, `TableHead`, `TableBody`, `TableRow`, `TableHeaderCell` y `TableCell` solo si encaja con los usos repetidos existentes; mantén HTML accesible y scroll horizontal en móvil.

Implementá un Toast accesible, anunciable con `aria-live`, con variantes de éxito, error e información. Reutilizalo después en tareas futuras; no migres aún los avisos de todas las páginas. No introduzcas una librería de componentes.

Verificá teclado, contraste en ambos temas y el build/lint disponible. Conservá las props existentes o explica cualquier incompatibilidad antes de hacerla.
```
