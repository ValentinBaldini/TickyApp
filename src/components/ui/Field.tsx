import type { ReactNode } from 'react';
import type { FieldError } from 'react-hook-form';

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: FieldError;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-red-600">{error.message}</span>
      ) : null}
    </label>
  );
}