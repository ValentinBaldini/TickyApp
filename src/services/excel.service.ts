import type { Project } from '../types/project';
import type { Ticket } from '../types/ticket';
import type { TimeEntry } from '../types/timeEntry';
import {
  calculateEntryTotal,
  calculateProjectTotals,
  calculateTicketTotals,
} from '../utils/calculations';
import { collator } from '../utils/collator';
import { todayISO } from '../utils/dates';

type Sheet = import('xlsx').WorkSheet;

const round2 = (value: number): number => Math.round(value * 100) / 100;

function withWidths(sheet: Sheet, widths: number[]): Sheet {
  sheet['!cols'] = widths.map((width) => ({ wch: width }));
  return sheet;
}

function buildProjectsRows(projects: Project[]): unknown[][] {
  const rows: unknown[][] = [['Proyecto', 'Estado', 'Creado']];
  const sorted = [...projects].sort((a, b) => collator.compare(a.name, b.name));
  for (const project of sorted) {
    rows.push([
      project.name,
      project.active ? 'Activo' : 'Inactivo',
      project.createdAt.slice(0, 10),
    ]);
  }
  return rows;
}

function buildTicketsRows(tickets: Ticket[], projects: Project[]): unknown[][] {
  const projectName = new Map(projects.map((project) => [project.id, project.name]));
  const rows: unknown[][] = [['Código', 'Título', 'Proyecto', 'Estado']];
  const sorted = [...tickets].sort(
    (a, b) =>
      collator.compare(
        projectName.get(a.projectId) ?? '',
        projectName.get(b.projectId) ?? '',
      ) || collator.compare(a.code, b.code),
  );
  for (const ticket of sorted) {
    rows.push([
      ticket.code,
      ticket.title,
      projectName.get(ticket.projectId) ?? '',
      ticket.active ? 'Activo' : 'Inactivo',
    ]);
  }
  return rows;
}

function buildRegistrosRows(
  entries: TimeEntry[],
  tickets: Ticket[],
  projects: Project[],
): unknown[][] {
  const projectName = new Map(projects.map((project) => [project.id, project.name]));
  const ticketMap = new Map(tickets.map((ticket) => [ticket.id, ticket]));
  const rows: unknown[][] = [
    ['Fecha', 'Proyecto', 'Código Ticket', 'Ticket', 'Horas', 'USD/h', 'Total USD', 'Descripción'],
  ];
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  for (const entry of sorted) {
    const ticket = ticketMap.get(entry.ticketId);
    rows.push([
      entry.date,
      projectName.get(ticket?.projectId ?? '') ?? '',
      ticket?.code ?? '',
      ticket?.title ?? '',
      entry.hours,
      entry.hourlyRate,
      round2(calculateEntryTotal(entry)),
      entry.description ?? '',
    ]);
  }
  return rows;
}

function buildResumenRows(
  entries: TimeEntry[],
  tickets: Ticket[],
  projects: Project[],
): unknown[][] {
  const projectName = new Map(projects.map((project) => [project.id, project.name]));
  const ticketMap = new Map(tickets.map((ticket) => [ticket.id, ticket]));

  const rows: unknown[][] = [['Resumen por proyecto']];
  rows.push(['Proyecto', 'Horas', 'USD']);
  const projectTotals = calculateProjectTotals(entries, tickets);
  const projectRows = [...projectTotals.entries()]
    .sort((a, b) => collator.compare(projectName.get(a[0]) ?? '', projectName.get(b[0]) ?? ''))
    .map(([projectId, total]) => [
      projectName.get(projectId) ?? '',
      total.hours,
      round2(total.usd),
    ]);
  rows.push(...projectRows);

  rows.push([]);
  rows.push(['Resumen por ticket']);
  rows.push(['Ticket', 'Proyecto', 'Horas', 'USD']);
  const ticketTotals = calculateTicketTotals(entries);
  const ticketRows = [...ticketTotals.entries()]
    .map(([ticketId, total]) => {
      const ticket = ticketMap.get(ticketId);
      return ticket
        ? [
            `${ticket.code} — ${ticket.title}`,
            projectName.get(ticket.projectId) ?? '',
            total.hours,
            round2(total.usd),
          ]
        : null;
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .sort((a, b) => collator.compare(String(a[1]), String(b[1])));
  rows.push(...ticketRows);

  return rows;
}

export async function exportExcel(data: {
  entries: TimeEntry[];
  tickets: Ticket[];
  projects: Project[];
}): Promise<void> {
  const XLSX = await import('xlsx');
  const workbook = XLSX.utils.book_new();
  const sheets: Array<{ name: string; rows: unknown[][]; widths: number[] }> = [
    {
      name: 'Resumen',
      rows: buildResumenRows(data.entries, data.tickets, data.projects),
      widths: [28, 22, 10, 10],
    },
    {
      name: 'Registros',
      rows: buildRegistrosRows(data.entries, data.tickets, data.projects),
      widths: [12, 18, 12, 32, 8, 8, 10, 32],
    },
    {
      name: 'Tickets',
      rows: buildTicketsRows(data.tickets, data.projects),
      widths: [12, 32, 18, 10],
    },
    {
      name: 'Proyectos',
      rows: buildProjectsRows(data.projects),
      widths: [24, 10, 12],
    },
  ];
  for (const { name, rows, widths } of sheets) {
    const sheet = withWidths(XLSX.utils.aoa_to_sheet(rows), widths);
    XLSX.utils.book_append_sheet(workbook, sheet, name);
  }
  const fileData = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([fileData], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const { saveOrDownload } = await import('../utils/desktop');
  await saveOrDownload(`control-horas-reporte-${todayISO()}.xlsx`, blob);
}