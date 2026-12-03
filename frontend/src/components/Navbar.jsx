import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from './Icon';
import NotificationPanel from './NotificationPanel';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../hooks/useNotifications';

export function Logo({ to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-2 font-bold tracking-tight text-slate-900">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white"><Icon name="tag" className="h-4 w-4" /></span>
      <span className="hidden sm:inline">Campus Lost &amp; Found</span>
    </Link>
  );
}

export default function Navbar({ onMenu }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [panel, setPanel] = useState(false);
  const [menu, setMenu] = useState(false);
  const wrap = useRef(null);
  const notes = useNotifications(Boolean(user));

  useEffect(() => {
    const close = (e) => { if (wrap.current && !wrap.current.contains(e.target)) { setPanel(false); setMenu(false); } };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        {user && <button className="btn-ghost -ml-2 p-2 lg:hidden" onClick={onMenu} aria-label="Open navigation"><Icon name="menu" /></button>}
        <Logo to={user ? '/dashboard' : '/'} />
        <div className="ml-auto flex items-center gap-1" ref={wrap}>
          {user ? (
            <>
              <div className="relative">
                <button className="btn-ghost relative p-2" onClick={() => { setPanel((p) => !p); setMenu(false); }} aria-label={`Notifications${notes.unreadCount ? `, ${notes.unreadCount} unread` : ''}`} aria-expanded={panel}>
                  <Icon name="bell" />
                  {notes.unreadCount > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">{notes.unreadCount > 9 ? '9+' : notes.unreadCount}</span>}
                </button>
                {panel && <NotificationPanel {...notes} onOpen={notes.markRead} onMarkAll={notes.markAll} onClose={() => setPanel(false)} />}
              </div>
              <div className="relative">
                <button className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-100" onClick={() => { setMenu((m) => !m); setPanel(false); }} aria-expanded={menu} aria-label="Account menu">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{user.name[0].toUpperCase()}</span>
                  <span className="hidden max-w-32 truncate text-sm font-medium sm:block">{user.name}</span>
                </button>
                {menu && (
                  <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                    <p className="truncate px-4 py-2 text-xs text-slate-500">{user.email}</p>
                    <Link to="/profile" onClick={() => setMenu(false)} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-slate-50"><Icon name="user" className="h-4 w-4" />Profile</Link>
                    <button onClick={async () => { await logout(); navigate('/'); }} className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-50"><Icon name="logout" className="h-4 w-4" />Log out</button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/browse" className="btn-ghost hidden sm:inline-flex">Browse</Link>
              <Link to="/login" className="btn-ghost">Log in</Link>
              <Link to="/register" className="btn-primary">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
