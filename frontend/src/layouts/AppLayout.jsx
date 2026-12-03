import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar, { STUDENT_NAV, ADMIN_NAV } from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import PublicLayout from './PublicLayout';

// One shell for students and admins; the nav list changes with the role.
export default function AppLayout({ admin = false, children }) {
  const [open, setOpen] = useState(false);
  const { isAdmin } = useAuth();
  const items = admin ? ADMIN_NAV : isAdmin ? [{ to: '/admin', label: 'Admin console', icon: 'shield' }, ...STUDENT_NAV] : STUDENT_NAV;
  return (
    <div className="min-h-screen">
      <Navbar onMenu={() => setOpen(true)} />
      <div className="lg:flex">
        <Sidebar items={items} open={open} onClose={() => setOpen(false)} title={admin ? 'Administration' : undefined} />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8"><div className="mx-auto max-w-6xl">{children || <Outlet />}</div></main>
      </div>
    </div>
  );
}

// Browse and item pages are public, but logged-in users keep their sidebar.
export function AdaptiveLayout() {
  const { user } = useAuth();
  return user ? <AppLayout /> : <PublicLayout />;
}
