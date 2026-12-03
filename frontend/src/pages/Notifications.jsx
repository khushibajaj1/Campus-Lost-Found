import { useState } from 'react';
import PageHeader from '../components/PageHeader';
import { NotificationRow } from '../components/NotificationPanel';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { SkeletonRows } from '../components/SkeletonLoader';
import { useFetch } from '../hooks/useFetch';
import { notificationsApi } from '../services';

export default function Notifications() {
  const [page, setPage] = useState(1);
  const [unread, setUnread] = useState(false);
  const { data, loading, error, refetch, reload } = useFetch(() => notificationsApi.list({ page, limit: 15, ...(unread ? { unread: 'true' } : {}) }), [page, unread]);
  const markAll = async () => { await notificationsApi.markAllRead(); reload(); };
  return (
    <>
      <PageHeader title="Notifications" subtitle="Updates on claims and your listings."
        actions={<><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={unread} onChange={(e) => { setUnread(e.target.checked); setPage(1); }} />Unread only</label>
          <button className="btn-secondary" onClick={markAll} disabled={!data?.unreadCount}>Mark all as read</button></>} />
      {error ? <ErrorState message={error.message} onRetry={refetch} /> : loading ? <SkeletonRows rows={4} />
        : data.items.length === 0 ? <EmptyState icon="bell" title={unread ? 'No unread notifications' : 'No notifications yet'} message="You will be notified when someone claims your item or responds to a claim." />
        : (
          <>
            <div className="card divide-y divide-slate-100 overflow-hidden">{data.items.map((n) => <NotificationRow key={n.id} n={n} onOpen={(x) => !x.isRead && notificationsApi.markRead(x.id)} />)}</div>
            <Pagination page={data.pagination.page} pages={data.pagination.pages} total={data.pagination.total} onChange={setPage} />
          </>
        )}
    </>
  );
}
