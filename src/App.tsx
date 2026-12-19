import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import DashboardPage from './pages/Dashboard';
import ProjectsPage from './pages/Projects';
import SettingsPage from './pages/Settings';
import TicketsPage from './pages/Tickets';
import TimeEntriesPage from './pages/TimeEntries';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/cargas" element={<TimeEntriesPage />} />
          <Route path="/tickets" element={<TicketsPage />} />
          <Route path="/proyectos" element={<ProjectsPage />} />
          <Route path="/configuracion" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}