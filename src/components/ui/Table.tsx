import type { HTMLAttributes, TableHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

type TableProps = TableHTMLAttributes<HTMLTableElement>;
type SectionProps = HTMLAttributes<HTMLTableSectionElement>;
type RowProps = HTMLAttributes<HTMLTableRowElement>;
type CellProps = HTMLAttributes<HTMLTableCellElement> & {
  scope?: 'col' | 'colgroup' | 'row' | 'rowgroup';
};

export function Table({ className, label = 'Tabla', ...rest }: TableProps & { label?: string }) {
  return (
    <div className="min-w-0 max-w-full overflow-x-auto" role="region" aria-label={label} tabIndex={0}>
      <table className={cn('ticky-table w-full text-left text-sm', className)} {...rest} />
    </div>
  );
}

export function TableHead({ className, ...rest }: SectionProps) {
  return <thead className={cn('ticky-table-head', className)} {...rest} />;
}

export function TableBody({ className, ...rest }: SectionProps) {
  return <tbody className={cn('ticky-table-body', className)} {...rest} />;
}

export function TableRow({ className, ...rest }: RowProps) {
  return <tr className={cn('ticky-table-row', className)} {...rest} />;
}

export function TableHeaderCell({ className, scope = 'col', ...rest }: CellProps) {
  return <th scope={scope} className={cn('ticky-table-header-cell', className)} {...rest} />;
}

export function TableCell({ className, ...rest }: CellProps) {
  return <td className={cn('ticky-table-cell', className)} {...rest} />;
}
