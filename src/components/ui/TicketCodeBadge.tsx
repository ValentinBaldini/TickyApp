import type { Project } from '../../types/project';
import { getProjectColor } from '../../utils/ticketPresentation';
import { Badge } from './Badge';

export function TicketCodeBadge({ code, projectId, projectColor }: { code: string; projectId: string; projectColor?: Project['color'] }) {
  const color = getProjectColor(projectId, projectColor);

  return (
    <Badge
      tone="project"
      className="min-w-0 max-w-full self-start break-all"
      style={{
        backgroundColor: `color-mix(in srgb, ${color} 18%, var(--ticky-surface))`,
        borderColor: `color-mix(in srgb, ${color} 55%, var(--ticky-surface))`,
      }}
    >
      {code}
    </Badge>
  );
}
