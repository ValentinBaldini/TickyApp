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
      <h1 className="ticky-page-title mb-6">{title}</h1>
      <EmptyState
        icon={icon}
        title="Pantalla en construcción"
        description={description}
      />
    </div>
  );
}
