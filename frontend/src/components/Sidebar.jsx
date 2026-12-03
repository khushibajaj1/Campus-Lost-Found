import { NavLink } from 'react-router-dom';
import Icon from './Icon';

export const STUDENT_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: 'home' },
  { to: '/browse', label: 'Browse items', icon: 'search' },
  { to: '/report/lost', label: 'Report lost item', icon: 'plus' },
  { to: '/report/found', label: 'Report found item', icon: 'plus' },
  { to: '/my-listings', label: 'My listings', icon: 'list' },
  { to: '/my-claims', label: 'My claims', icon: 'inbox' },
  { to: '/notifications', label: 'Notifications', icon: 'bell' },
  { to: '/profile', label: 'Profile', icon: 'user' },
];
export const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: 'chart', end: true },
  { to: '/admin/listings', label: 'Listings', icon: 'list' },
  { to: '/admin/claims', label: 'Claims', icon: 'inbox' },
  { to: '/admin/users', label: 'Users', icon: 'users' },
  { to: '/admin/reports', label: 'Reports', icon: 'flag' },
  { to: '/profile', label: 'Profile', icon: 'user' },
];

export default function Sidebar({ items, open, onClose, title }) {
  const link = ({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'}`;
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-slate-200 bg-white pt-4 transition-transform lg:sticky lg:top-16 lg:z-0 lg:h-[calc(100vh-4rem)] lg:translate-x-0 lg:pt-6 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-4 pb-3 lg:hidden"><span className="font-bold">Menu</span><button onClick={onClose} className="btn-ghost p-2" aria-label="Close navigation"><Icon name="x" /></button></div>
        {title && <p className="px-6 pb-2 text-xs font-semibold text-slate-400">{title}</p>}
        <nav className="space-y-1 px-3" aria-label="Main navigation">
          {items.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} onClick={onClose} className={link}><Icon name={n.icon} className="h-[18px] w-[18px]" />{n.label}</NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
