# Plan de implementación — Integración Jira

## Objetivo

Sincronizar tickets de Jira con Control de Horas para evitar cargarlos a mano.

Jira será la fuente de datos para los tickets. Control de Horas conservará su
rol actual: registrar horas, aplicar tarifas, cerrar meses y emitir reportes.

## Alcance funcional

Al sincronizar, la aplicación podrá:

- crear un ticket local cuando se asigne en Jira a la persona usuaria;
- actualizar título, estado y enlace del ticket si cambian en Jira;
- activar o desactivar el ticket local según su estado en Jira;
- asociar proyectos de Jira con proyectos locales;
- conservar intactas las cargas de horas, tarifas y cierres mensuales locales.

La sincronización no debe crear, editar ni cerrar issues en Jira durante las
primeras fases. Será unidireccional: Jira → Control de Horas.

## Principios y decisiones

- No guardar tokens de Jira en IndexedDB ni en el código fuente.
- Solicitar únicamente permisos de lectura durante la primera versión.
- Usar la clave de Jira, por ejemplo `LIT-123`, como identificador externo único.
- No eliminar tickets locales que tengan cargas de horas; se desactivarán.
- Mostrar una vista previa y un resumen antes de aplicar cambios masivos.
- Registrar la fecha de la última sincronización y los errores de forma visible.

## Modelo de datos

Extender `Ticket` con campos opcionales:

```ts
type Ticket = {
  // Campos existentes
  jiraIssueKey?: string;
  jiraUrl?: string;
  jiraStatus?: string;
  jiraUpdatedAt?: string;
  jiraProjectKey?: string;
};
```

Crear una tabla `jiraProjectMappings` para relacionar un proyecto remoto con uno
local:

```ts
type JiraProjectMapping = {
  id: string;
  jiraProjectKey: string;
  jiraProjectName: string;
  localProjectId: string;
  createdAt: string;
  updatedAt: string;
};
```

Crear una tabla `jiraSyncSettings` para preferencias no sensibles:

```ts
type JiraSyncSettings = {
  id: 'jira';
  cloudSiteName?: string;
  syncAssignedIssues: boolean;
  syncCompletedIssues: boolean;
  lastSyncedAt?: string;
};
```

Las migraciones de Dexie deben preservar los datos existentes y ampliar el
backup JSON para incluir ambos modelos.

## Fase 1 — Preparación local

1. Añadir modelos, migración de IndexedDB, esquemas Zod y soporte de backup.
2. Crear utilidades puras para comparar issue remoto y ticket local.
3. Añadir el enlace a Jira en la vista de Tickets y Cargas cuando exista.
4. Agregar pruebas para las reglas de creación, actualización y desactivación.

Resultado: la app entiende tickets vinculados a Jira, sin conectarse todavía.

## Fase 2 — Configuración y mapeo

1. Agregar `Configuración → Integraciones → Jira`.
2. Permitir seleccionar o crear el mapeo Proyecto Jira → Proyecto local.
3. Guardar preferencias de sincronización: tickets asignados, tickets completados
   y período a consultar.
4. Mostrar estado de conexión, última sincronización y errores recuperables.

Resultado: la persona usuaria controla explícitamente qué proyectos se importan.

## Fase 3 — Sincronización manual de solo lectura

1. Implementar un servicio `jira.service.ts` desacoplado de la interfaz.
2. Consultar issues mediante JQL, inicialmente los asignados a la persona usuaria.
3. Mostrar una vista previa: nuevos, actualizados, desactivados y omitidos.
4. Requerir confirmación antes de aplicar los cambios locales.
5. Incorporar botón `Sincronizar ahora` y un resumen final.

Reglas de resolución:

- Si `jiraIssueKey` ya existe, actualizar el ticket local asociado.
- Si no existe y hay mapeo de proyecto, crear el ticket local.
- Si no existe mapeo, dejarlo como omitido y explicar el motivo.
- Si Jira marca el issue como finalizado, desactivar el ticket local.
- Nunca borrar cargas de horas ni modificar registros de meses cerrados.

Resultado: importar y actualizar tickets de forma controlada.

## Fase 4 — Sincronización automática mientras la app está abierta

1. Ejecutar una sincronización al abrir la aplicación, si hay conexión válida.
2. Permitir configurar una frecuencia moderada, por ejemplo cada 30 o 60 minutos.
3. Evitar sincronizaciones concurrentes y aplicar límites de reintento.
4. Mostrar una notificación local cuando haya tickets nuevos o cambios relevantes.

Resultado: los tickets asignados aparecen sin intervención frecuente, mientras la
aplicación está abierta.

## Fase 5 — Automatización con la app cerrada (opcional)

Para recibir cambios en tiempo real cuando la aplicación esté cerrada se necesita
un componente accesible desde Internet. Jira envía webhooks a una URL pública; una
aplicación local no puede recibirlos directamente.

Alternativas:

1. Servicio backend pequeño que recibe webhooks y entrega cambios al abrir la app.
2. Integración Forge de Atlassian que procesa eventos y expone una API propia.
3. Programación periódica en un servicio externo que consulta Jira y guarda una
   cola de cambios.

Esta fase debe evaluarse solo si la sincronización al abrir la app no resulta
suficiente, ya que agrega infraestructura, costos y responsabilidades de seguridad.

## Autenticación y seguridad

Para una integración distribuible se debe usar OAuth 2.0 3LO con permisos mínimos
de lectura. Los secretos y tokens de larga duración no deben almacenarse en el
frontend ni en IndexedDB.

Antes de implementar, confirmar:

- si el Jira utilizado es Cloud o Data Center/Server;
- si existe permiso para registrar una integración OAuth en Atlassian;
- qué proyectos y estados deben sincronizarse;
- si se requiere solo lectura o también escribir worklogs en Jira a futuro.

Atlassian recomienda OAuth 2.0 3LO para integraciones y reserva los API tokens
para scripts o bots personales. Revisar la documentación vigente antes de elegir
la arquitectura definitiva.

## Posible fase posterior — Worklogs

Una vez estabilizada la importación, se puede ofrecer exportar cargas de horas de
Control de Horas hacia worklogs de Jira. Esta función debe ser opt-in, mostrar una
vista previa y evitar duplicados mediante un identificador externo por carga.

No debe implementarse junto con la sincronización inicial.

## Criterios de aceptación de la primera versión útil

1. Se puede mapear al menos un proyecto Jira a un proyecto local.
2. Un issue asignado importa su clave, título, estado y enlace.
3. Una sincronización repetida no duplica tickets.
4. Un issue completado desactiva, pero no borra, su ticket local.
5. Las cargas históricas y los meses cerrados no se alteran.
6. El backup exporta e importa las referencias y mapeos de Jira.
7. Un error remoto no impide usar normalmente Control de Horas.
