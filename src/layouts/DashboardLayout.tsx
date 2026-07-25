import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { DashboardShell } from './DashboardShell';
import { ContenidoCargando } from '../ui/PantallaCargando';

export function DashboardLayout() {
  return (
    <DashboardShell>
      <Suspense fallback={<ContenidoCargando />}>
        <Outlet />
      </Suspense>
    </DashboardShell>
  );
}
