# Objetivo

Crear una aplicación web estática para reemplazar el Excel de control de horas.

La aplicación debe funcionar localmente, sin backend y sin autenticación.

Debe permitir:

- crear proyectos
- crear tickets asociados a proyectos
- registrar horas trabajadas por fecha
- definir una tarifa USD/hora
- visualizar totales por ticket
- visualizar totales por proyecto
- visualizar totales mensuales y anuales
- filtrar por año, mes y proyecto
- exportar los datos
- importar backups
- persistir toda la información localmente

La aplicación debe ser simple, mantenible y fácil de extender.

---

# Stack

Usar:

- React
- TypeScript
- Vite
- IndexedDB para persistencia
- Dexie.js como wrapper de IndexedDB
- React Hook Form
- Zod
- Tailwind CSS
- Lucide React para iconos
- SheetJS/xlsx para exportación Excel

No utilizar:

- backend
- Firebase
- Supabase
- APIs externas
- autenticación
- localStorage como almacenamiento principal

localStorage puede utilizarse únicamente para preferencias simples de UI.

---

# Principio de datos

No guardar directamente un total de horas dentro del ticket.

Un ticket debe poder tener múltiples registros de trabajo.

Ejemplo:

Ticket 01.4

- 03/09/2026 → 2 horas
- 04/09/2026 → 3 horas
- 07/09/2026 → 3 horas

Total calculado:

8 horas

Los totales siempre deben calcularse a partir de los registros de horas.

---

# Modelos

## Project

```ts
type Project = {
  id: string;
  name: string;
  active: boolean;
  createdAt: string;
};
```

---

## Ticket

```ts
type Ticket = {
  id: string;
  projectId: string;
  code: string;
  title: string;
  active: boolean;
  createdAt: string;
};
```

Ejemplo:

```ts
{
  id: "uuid",
  projectId: "project-1",
  code: "01.4",
  title: "Editar y eliminar categorías",
  active: true,
  createdAt: "2026-09-08T18:00:00"
}
```

---

## TimeEntry

```ts
type TimeEntry = {
  id: string;
  ticketId: string;
  date: string;
  hours: number;
  hourlyRate: number;
  description?: string;
  createdAt: string;
};
```

Ejemplo:

```ts
{
  id: "uuid",
  ticketId: "ticket-01-4",
  date: "2026-09-08",
  hours: 4,
  hourlyRate: 4.5,
  description: "Implementación del formulario",
  createdAt: "2026-09-08T18:00:00"
}
```

No guardar el total USD.

Calcularlo siempre:

```ts
totalUsd = hours * hourlyRate;
```

---

# Base de datos IndexedDB

Crear una base usando Dexie.

Tablas:

```ts
projects
tickets
timeEntries
settings
```

Relaciones:

```text
Project
   ↓
Ticket
   ↓
TimeEntry
```

Agregar índices útiles para:

- projectId
- ticketId
- date

Evitar duplicar información innecesariamente.

---

# Estructura sugerida

```text
src/
  components/
    layout/
    ui/
    forms/
    tables/

  pages/
    Dashboard/
    TimeEntries/
    Tickets/
    Projects/
    Settings/

  db/
    database.ts

  hooks/
    useProjects.ts
    useTickets.ts
    useTimeEntries.ts

  services/
    backup.service.ts
    excel.service.ts

  utils/
    calculations.ts
    dates.ts
    currency.ts

  schemas/
    project.schema.ts
    ticket.schema.ts
    timeEntry.schema.ts

  types/
    project.ts
    ticket.ts
    timeEntry.ts

  App.tsx
```

No sobrearquitecturar.

Crear componentes reutilizables solo cuando realmente se reutilicen.

---

# Navegación

Sidebar o navbar simple con:

```text
Dashboard
Cargas
Tickets
Proyectos
Configuración
```

No es necesario React Router si la aplicación puede mantenerse simple, pero usar React Router si mejora claramente la organización.

---

# Fase 1 — Configuración inicial

Crear proyecto Vite con:

```text
React
TypeScript
```

Instalar dependencias.

Configurar:

- Tailwind
- Dexie
- React Hook Form
- Zod
- Lucide

Crear layout base.

Resultado esperado:

La aplicación debe abrir correctamente y mostrar la navegación principal.

---

# Fase 2 — Persistencia local

Crear:

```text
src/db/database.ts
```

Inicializar IndexedDB con Dexie.

Crear las tablas:

```text
projects
tickets
timeEntries
settings
```

Agregar funciones básicas:

```ts
createProject()
updateProject()
deleteProject()

createTicket()
updateTicket()
deleteTicket()

createTimeEntry()
updateTimeEntry()
deleteTimeEntry()
```

Preferir soft delete o campo `active` para proyectos y tickets que ya tengan registros asociados.

No eliminar datos relacionados accidentalmente.

---

# Fase 3 — Proyectos

Crear pantalla:

```text
/proyectos
```

Debe permitir:

- listar proyectos
- crear proyecto
- editar proyecto
- activar/desactivar proyecto

Formulario:

```text
Nombre
```

Validaciones:

- obligatorio
- máximo razonable de caracteres
- trim
- evitar proyectos duplicados por nombre

---

# Fase 4 — Tickets

Crear pantalla:

```text
/tickets
```

Mostrar:

```text
Código
Título
Proyecto
Estado
Acciones
```

Permitir:

- crear ticket
- editar ticket
- activar/desactivar ticket

Formulario:

```text
Proyecto
Código
Título
```

Validaciones:

- proyecto obligatorio
- código obligatorio
- título obligatorio

Evitar tickets duplicados dentro del mismo proyecto utilizando:

```text
projectId + code
```

Ejemplo válido:

```text
LITDATA
01.4
Editar y eliminar categorías
```

---

# Fase 5 — Carga de horas

Crear pantalla principal de carga.

Formulario:

```text
Fecha
Proyecto
Ticket
Horas
USD/hora
Descripción
```

Flujo:

1. seleccionar proyecto
2. cargar únicamente los tickets pertenecientes al proyecto seleccionado
3. seleccionar ticket
4. ingresar horas
5. ingresar tarifa
6. guardar

La tarifa USD/hora debe venir por defecto desde Configuración.

Debe ser posible modificarla para un registro particular.

Validaciones:

```text
fecha obligatoria
proyecto obligatorio
ticket obligatorio
horas > 0
USD/hora >= 0
```

Permitir horas decimales.

Ejemplo:

```text
1
1.5
2
2.25
```

---

# Historial de cargas

Debajo del formulario mostrar registros recientes.

Columnas:

```text
Fecha
Proyecto
Ticket
Horas
USD/h
Total USD
Descripción
Acciones
```

Permitir:

- editar registro
- eliminar registro

Antes de eliminar mostrar confirmación.

---

# Fase 6 — Configuración

Crear pantalla:

```text
/configuracion
```

Agregar:

```text
Tarifa USD/hora por defecto
```

Ejemplo:

```text
4.50
```

Guardar en IndexedDB.

La carga de horas debe utilizar automáticamente esta tarifa cuando se crea un registro nuevo.

Importante:

Modificar la tarifa global NO debe modificar registros históricos.

Cada TimeEntry debe conservar la tarifa que tenía al momento de registrarse.

---

# Fase 7 — Dashboard mensual

Crear Dashboard.

Filtros:

```text
Año
Mes
Proyecto
```

Proyecto debe incluir opción:

```text
Todos
```

Por defecto:

```text
Año actual
Mes actual
Todos los proyectos
```

---

# Métricas principales

Mostrar cards:

```text
Horas trabajadas
Total USD
Cantidad de tickets
Cantidad de proyectos
```

Ejemplo:

```text
82 h
USD 369
14 tickets
3 proyectos
```

Los cálculos deben derivarse de TimeEntry.

---

# Resumen por ticket

Tabla:

```text
Ticket
Proyecto
Horas
USD
```

Agrupar todos los TimeEntry correspondientes al mismo ticket.

Ejemplo:

```text
01.4 Editar categorías
8 h
USD 36
```

No mostrar múltiples filas por cada carga.

---

# Resumen por proyecto

Tabla:

```text
Proyecto
Horas
USD
Tickets
```

Ejemplo:

```text
LITDATA
32 h
USD 144
4 tickets
```

---

# Fase 8 — Resumen anual

Agregar selector:

```text
Año
```

Mostrar:

```text
Mes
Horas
USD
```

Ejemplo:

```text
Enero       120 h    USD 540
Febrero     143 h    USD 643.50
Marzo       130 h    USD 585
```

Agregar también:

```text
Total anual horas
Total anual USD
```

---

# Fase 9 — Gráficos

Agregar gráficos simples únicamente después de que todos los cálculos funcionen.

Por ejemplo:

```text
Horas por mes
USD por mes
Horas por proyecto
```

No agregar gráficos antes de terminar correctamente la lógica principal.

---

# Fase 10 — Backup

Agregar función:

```text
Exportar backup
```

Generar archivo:

```text
control-horas-backup-YYYY-MM-DD.json
```

Debe incluir:

```ts
{
  version: 1,
  exportedAt: string,
  projects: [],
  tickets: [],
  timeEntries: [],
  settings: {}
}
```

---

# Importar backup

Agregar:

```text
Importar backup
```

Validar estructura usando Zod antes de importar.

Antes de reemplazar los datos actuales mostrar advertencia.

Nunca importar JSON sin validarlo.

---

# Fase 11 — Exportar Excel

Agregar:

```text
Exportar Excel
```

Generar `.xlsx`.

Crear hojas:

```text
Resumen
Registros
Tickets
Proyectos
```

## Hoja Resumen

Incluir:

```text
Proyecto
Horas
USD
```

y resumen por ticket.

## Hoja Registros

Exportar:

```text
Fecha
Proyecto
Código Ticket
Ticket
Horas
USD/h
Total USD
Descripción
```

La exportación debe usar los filtros actuales del dashboard si existen.

---

# Utilidades de cálculo

Centralizar cálculos en:

```text
utils/calculations.ts
```

Ejemplos:

```ts
calculateEntryTotal()
calculateTicketTotals()
calculateProjectTotals()
calculateMonthlyTotals()
calculateYearlyTotals()
```

No duplicar lógica de sumas entre componentes.

---

# Manejo de fechas

Guardar fechas de trabajo como:

```text
YYYY-MM-DD
```

Ejemplo:

```text
2026-09-08
```

No guardar fechas de trabajo dependiendo del timezone del navegador.

Evitar errores como que una entrada del 08/09 aparezca como 07/09.

Para `createdAt` sí utilizar timestamp ISO.

---

# Estado vacío

Todas las pantallas deben manejar correctamente estados sin datos.

Ejemplo:

```text
Todavía no hay proyectos.
Crear primer proyecto.
```

```text
No hay registros para septiembre de 2026.
```

No mostrar tablas vacías sin explicación.

---

# UX

La aplicación debe priorizar velocidad de carga de datos.

Idealmente debería ser posible registrar una carga en pocos segundos.

Después de guardar:

- limpiar horas
- limpiar descripción
- mantener fecha
- mantener proyecto
- opcionalmente mantener ticket

Esto permite cargar varias jornadas del mismo ticket rápidamente.

---

# Confirmaciones

Solicitar confirmación antes de:

- eliminar registro de horas
- eliminar proyecto
- eliminar ticket
- importar backup reemplazando datos

---

# Diseño

Diseño simple tipo dashboard.

Usar:

- fondo claro
- cards
- bordes suaves
- tablas simples
- buena separación
- responsive

No dedicar demasiado tiempo inicialmente a animaciones.

Priorizar funcionalidad.

---

# Responsive

Debe funcionar correctamente al menos en:

```text
Desktop
Tablet
Mobile
```

En mobile las tablas pueden transformarse en cards si fuera necesario.

---

# Datos iniciales

No hardcodear proyectos reales dentro de la aplicación.

Si se quieren datos de prueba, agregarlos únicamente durante desarrollo y removerlos antes de finalizar.

---

# Calidad

Usar TypeScript estricto.

Evitar:

```ts
any
```

Usar tipos explícitos.

Evitar estados derivados innecesarios.

Si algo puede calcularse desde los datos existentes, calcularlo en lugar de guardarlo duplicado.

---

# Criterios de aceptación generales

La aplicación debe permitir:

1. crear un proyecto
2. crear tickets dentro del proyecto
3. registrar varias cargas de horas para un mismo ticket
4. modificar cargas
5. eliminar cargas
6. visualizar total de horas por ticket
7. visualizar total USD por ticket
8. visualizar total por proyecto
9. visualizar total mensual
10. visualizar total anual
11. filtrar por año
12. filtrar por mes
13. filtrar por proyecto
14. persistir datos al cerrar el navegador
15. exportar backup JSON
16. importar backup JSON
17. exportar Excel
18. mantener los históricos de tarifas USD/hora correctamente

---

# Orden de implementación

Implementar estrictamente en este orden:

```text
1. Setup
2. IndexedDB
3. Proyectos
4. Tickets
5. Registros de horas
6. Configuración USD/h
7. Dashboard mensual
8. Resumen por tickets
9. Resumen por proyectos
10. Resumen anual
11. Backup JSON
12. Exportación Excel
13. Gráficos
14. Responsive y mejoras UX
```

No empezar una fase avanzada si la anterior todavía tiene errores.

---

# Primera tarea

Comenzar únicamente por:

```text
Fase 1
Fase 2
Fase 3
```

Es decir:

- inicializar React + TypeScript + Vite
- configurar Tailwind
- instalar y configurar Dexie
- crear modelos y base IndexedDB
- implementar CRUD de proyectos
- crear la pantalla de proyectos

No implementar todavía:

- tickets
- cargas de horas
- dashboard
- Excel
- gráficos

Cuando Fase 1, 2 y 3 estén terminadas, revisar la arquitectura antes de avanzar.