import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Clock3,
  FolderKanban,
  LayoutDashboard,
  Settings,
  Tag,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { timerService } from '../../services/timer.dexie';
import { TickyBrand } from './TickyBrand';
import { useTheme } from '../../hooks/useTheme';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/cargas', label: 'Cargas', icon: Clock3, end: false },
  { to: '/tickets', label: 'Tickets', icon: Tag, end: false },
  { to: '/proyectos', label: 'Proyectos', icon: FolderKanban, end: false },
  { to: '/configuracion', label: 'Configuración', icon: Settings, end: false },
];

function NavList({ direction }: { direction: 'row' | 'col' }) {
  return (
    <nav aria-label="Navegación principal">
      <ul
        className={cn(
          'flex gap-1.5',
          direction === 'row' ? 'w-max min-w-full items-center' : 'flex-col',
        )}
      >
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-11 items-center gap-3 rounded-control border-outline px-3 text-sm font-semibold transition-colors',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus focus-visible:shadow-focus',
                  direction === 'row' ? 'whitespace-nowrap' : 'w-full',
                  isActive
                    ? 'border-brand bg-brand/10 text-ink'
                    : 'border-transparent text-ink-muted hover:border-stroke hover:bg-surface-raised hover:text-ink',
                )
              }
            >
              <Icon aria-hidden="true" className="size-[1.125rem] shrink-0" strokeWidth={2} />
              <span>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function AppLayoutContent() {
  useTheme();
  const [timerPauseFailed, setTimerPauseFailed] = useState(false);

  useEffect(() => {
    let mounted = true;
    void timerService.pauseIfRunning().catch(() => {
      if (mounted) setTimerPauseFailed(true);
    });
    return () => { mounted = false; };
  }, []);

  return (
    <div className="min-h-screen bg-canvas text-ink md:flex">
      <a
        className="sr-only z-50 rounded-control bg-surface px-4 py-3 font-semibold text-ink shadow-raised focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        href="#main-content"
      >
        Saltar al contenido
      </a>

      <aside className="sticky top-0 z-30 hidden h-dvh w-64 shrink-0 flex-col border-r border-stroke bg-surface md:flex">
        <div className="flex min-h-24 items-center border-b border-stroke px-6">
          <TickyBrand />
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 text-xs font-bold uppercase tracking-[0.16em] text-ink-muted">
            Tu espacio
          </p>
          <NavList direction="col" />
        </div>
        <div className="border-t border-stroke px-6 py-4 text-xs text-ink-muted">
          Cada hora cuenta.
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 min-w-0 border-b border-stroke bg-surface/95 backdrop-blur md:hidden">
          <div className="flex min-h-16 items-center px-4">
            <TickyBrand compact />
          </div>
          <div className="w-full min-w-0 overflow-x-auto border-t border-stroke px-2 py-2 [scrollbar-width:thin]">
            <NavList direction="row" />
          </div>
        </header>

        <main
          className="mx-auto w-full max-w-6xl min-w-0 flex-1 overflow-x-clip px-4 pb-10 pt-6 sm:px-6 sm:pt-8 lg:px-8"
          id="main-content"
          tabIndex={-1}
        >
          {timerPauseFailed && (
            <p className="mb-4 rounded-control border-outline border-danger bg-danger-subtle px-4 py-3 text-sm text-danger" role="alert">
              No se pudo pausar la sesión de tiempo guardada. Reabrí la aplicación para intentarlo de nuevo.
            </p>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function AppLayout() {
  return <AppLayoutContent />;
}
