import { NavLink, Outlet } from 'react-router-dom';
import {
  Clock,
  FolderKanban,
  LayoutDashboard,
  Settings,
  Tag,
} from 'lucide-react';
import { cn } from '../../utils/cn';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/cargas', label: 'Cargas', icon: Clock, end: false },
  { to: '/tickets', label: 'Tickets', icon: Tag, end: false },
  { to: '/proyectos', label: 'Proyectos', icon: FolderKanban, end: false },
  { to: '/configuracion', label: 'Configuración', icon: Settings, end: false },
];

function NavList({ direction }: { direction: 'row' | 'col' }) {
  return (
    <nav
      className={cn(
        'flex gap-1',
        direction === 'row' ? 'items-center' : 'flex-col',
      )}
    >
      {navItems.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cn(
              'flex shrink-0 items-center gap-3 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
            )
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export function AppLayout() {
  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="flex h-14 items-center border-b border-slate-200 px-4">
          <span className="text-sm font-bold text-slate-900">Control de Horas</span>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <NavList direction="col" />
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white md:hidden">
        <div className="flex h-14 items-center px-4">
          <span className="text-sm font-bold text-slate-900">Control de Horas</span>
        </div>
        <div className="overflow-x-auto border-t border-slate-100 px-2 py-2">
          <NavList direction="row" />
        </div>
      </header>

      <main className="md:pl-60">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}