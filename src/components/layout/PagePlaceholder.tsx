import type { ReactNode } from 'react';
import { EmptyState } from '../ui/EmptyState';

export function PagePlaceholder({
  title,
  icon,
  description,
}: {
  title: string;
  icon: ReactNode;
  description: string;
}) {
  return (
    <div>
      <h1 className="mb-6 text-xl font-bold text-ink">{title}</h1>
      <EmptyState
        icon={icon}
        title="Pantalla en construcción"
        description={description}
      />
    </div>
  );
}
