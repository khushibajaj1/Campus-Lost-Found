import { Link } from 'react-router-dom';
import Icon from './Icon';
import { timeAgo } from '../utils/format';

export const notificationLink = (n) => (n.claimId ? `/claims/${n.claimId}` : n.itemId ? `/items/${n.itemId}` : '/notifications');

export function NotificationRow({ n, onOpen }) {
  return (
    <Link to={notificationLink(n)} onClick={() => onOpen?.(n)}
      className={`flex gap-3 px-4 py-3 text-sm hover:bg-slate-50 ${n.isRead ? '' : 'bg-brand-50/50'}`}>
      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.isRead ? 'bg-transparent' : 'bg-brand-600'}`} aria-label={n.isRead ? undefined : 'Unread'} />
      <span className="min-w-0 flex-1">
        <span className="block text-slate-800">{n.message}</span>
        <span className="text-xs text-slate-500">{timeAgo(n.createdAt)}</span>
      </span>
    </Link>
  );
}

export default function NotificationPanel({ items, unreadCount, onOpen, onMarkAll, onClose }) {
  return (
    <div className="absolute right-0 z-40 mt-2 w-[22rem] max-w-[92vw] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl" role="dialog" aria-label="Notifications">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <h2 className="text-sm font-semibold">Notifications</h2>
        <button onClick={onMarkAll} disabled={!unreadCount} className="text-xs font-semibold text-brand-600 hover:underline disabled:text-slate-400 disabled:no-underline">Mark all as read</button>
      </div>
      <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
        {items.length === 0
          ? <p className="flex flex-col items-center gap-2 px-4 py-10 text-sm text-slate-500"><Icon name="bell" className="h-6 w-6 text-slate-300" />You are all caught up.</p>
          : items.map((n) => <NotificationRow key={n.id} n={n} onOpen={(x) => { onOpen(x); onClose(); }} />)}
      </div>
      <Link to="/notifications" onClick={onClose} className="block border-t border-slate-100 px-4 py-2.5 text-center text-xs font-semibold text-brand-600 hover:bg-slate-50">View all notifications</Link>
    </div>
  );
}
