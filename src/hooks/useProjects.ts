import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { db } from '../db/database';
import type { Project } from '../types/project';
import { collator } from '../utils/collator';

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const subscription = liveQuery(() => db.projects.toArray()).subscribe({
      next: (result) => {
        setProjects([...result].sort((a, b) => collator.compare(a.name, b.name)));
        setError(null);
        setLoading(false);
      },
      error: () => { setError('No se pudieron leer los proyectos guardados.'); setLoading(false); },
    });
    return () => subscription.unsubscribe();
  }, []);

  return { projects, loading, error };
}
