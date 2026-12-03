import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import ItemCard from '../components/ItemCard';
import { SkeletonCard } from '../components/SkeletonLoader';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { Badge } from '../components/StatusBadge';
import { useFetch } from '../hooks/useFetch';
import { itemsApi } from '../services';
import { cleanParams } from '../utils/format';

export default function MyListings() {
  const [filters, setFilters] = useState({ status: '', itemType: '', page: 1 });
  const { data, loading, error, refetch } = useFetch(() => itemsApi.mine(cleanParams({ ...filters, limit: 9 })), [JSON.stringify(filters)]);
  const set = (patch) => setFilters((f) => ({ ...f, page: 1, ...patch }));

  return (
    <>
      <PageHeader title="My listings" subtitle="Everything you have reported. Open a listing to review claims or update its status."
        actions={<><Link to="/report/lost" className="btn-primary">Report lost</Link><Link to="/report/found" className="btn-secondary">Report found</Link></>} />
      <div className="mb-5 flex flex-wrap gap-3">
        <select aria-label="Filter by status" className="input w-auto" value={filters.status} onChange={(e) => set({ status: e.target.value })}>
          <option value="">All statuses</option>{['active', 'claimed', 'returned', 'closed'].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
        </select>
        <select aria-label="Filter by type" className="input w-auto" value={filters.itemType} onChange={(e) => set({ itemType: e.target.value })}>
          <option value="">Lost and found</option><option value="lost">Lost</option><option value="found">Found</option>
        </select>
      </div>
      {error ? <ErrorState message={error.message} onRetry={refetch} />
        : loading ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <SkeletonCard key={i} />)}</div>
        : data.items.length === 0 ? <EmptyState icon="list" title="No listings here" message="Items you report will appear here." action={<Link to="/report/lost" className="btn-primary">Report an item</Link>} />
        : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {data.items.map((it) => (
                <ItemCard key={it.id} item={it} footer={
                  <div className="flex items-center justify-between gap-2">
                    {it.pendingClaims ? <Badge tone="amber">{it.pendingClaims} pending {it.itemType === 'found' ? 'claim' : 'response'}{it.pendingClaims > 1 ? 's' : ''}</Badge> : <span className="text-xs text-slate-400">No pending requests</span>}
                    <div className="flex gap-2"><Link to={`/listings/${it.id}/claims`} className="btn-secondary btn-sm">Claims</Link>
                      {!['returned', 'removed'].includes(it.listingStatus) && <Link to={`/items/${it.id}/edit`} className="btn-secondary btn-sm">Edit</Link>}</div>
                  </div>} />
              ))}
            </div>
            <Pagination page={data.pagination.page} pages={data.pagination.pages} total={data.pagination.total} onChange={(page) => setFilters((f) => ({ ...f, page }))} />
          </>
        )}
    </>
  );
}
