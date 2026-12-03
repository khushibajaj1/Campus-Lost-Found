import { Link } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import ErrorState from '../../components/ErrorState';
import { Skeleton } from '../../components/SkeletonLoader';
import StatusBadge, { TypeBadge } from '../../components/StatusBadge';
import { useFetch } from '../../hooks/useFetch';
import { adminApi } from '../../services';
import { CATEGORY_LABEL } from '../../constants';
import { timeAgo } from '../../utils/format';

const CARDS = [
  ['users', 'Total users'], ['listings', 'Total listings'], ['lost', 'Lost items'], ['found', 'Found items'],
  ['returned', 'Returned items'], ['pendingClaims', 'Pending claims'], ['openReports', 'Open reports'], ['recoveryRate', 'Recovery rate'],
];

export default function AdminDashboard() {
  const { data, loading, error, refetch } = useFetch(() => adminApi.dashboard(), []);
  if (error) return <ErrorState message={error.message} onRetry={refetch} />;
  const max = Math.max(1, ...(data?.byCategory || []).map((c) => c.count));
  const dmax = Math.max(1, ...(data?.dailyListings || []).map((c) => c.count));
  return (
    <>
      <PageHeader title="Admin overview" subtitle="Live platform statistics from the database." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {CARDS.map(([key, label]) => (
          <div key={key} className="card p-4"><p className="text-sm text-slate-500">{label}</p>
            {loading ? <Skeleton className="mt-2 h-7 w-14" /> : <p className="mt-1 text-2xl font-bold">{data.stats[key]}{key === 'recoveryRate' ? '%' : ''}</p>}</div>
        ))}
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-semibold">Listings by category</h2>
          {loading ? <Skeleton className="mt-4 h-40" /> : data.byCategory.length === 0 ? <p className="mt-4 text-sm text-slate-500">No data yet.</p> : (
            <ul className="mt-4 space-y-3">{data.byCategory.map((c) => (
              <li key={c.category} className="text-sm"><div className="mb-1 flex justify-between"><span>{CATEGORY_LABEL[c.category] || c.category}</span><span className="font-semibold">{c.count}</span></div>
                <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-500" style={{ width: `${(c.count / max) * 100}%` }} /></div></li>
            ))}</ul>)}
        </section>
        <section className="card p-5">
          <h2 className="font-semibold">New listings, last 14 days</h2>
          {loading ? <Skeleton className="mt-4 h-40" /> : data.dailyListings.length === 0 ? <p className="mt-4 text-sm text-slate-500">No listings in this period.</p> : (
            <div className="mt-4 flex h-40 items-end gap-1.5" role="img" aria-label="Bar chart of listings per day">
              {data.dailyListings.map((d) => (
                <div key={d.date} className="group flex flex-1 flex-col items-center justify-end" title={`${d.date}: ${d.count}`}>
                  <span className="mb-1 text-[10px] font-semibold text-slate-500">{d.count}</span>
                  <div className="w-full rounded-t bg-brand-500" style={{ height: `${(d.count / dmax) * 100}%`, minHeight: 4 }} />
                  <span className="mt-1 text-[10px] text-slate-400">{d.date.slice(8)}</span>
                </div>))}
            </div>)}
        </section>
        <section className="card p-5">
          <div className="flex justify-between"><h2 className="font-semibold">Recent listings</h2><Link to="/admin/listings" className="text-sm font-semibold text-brand-600 hover:underline">Manage</Link></div>
          <ul className="mt-3 divide-y divide-slate-100">{(data?.recentItems || []).map((i) => (
            <li key={i.id} className="flex items-center gap-2 py-2.5 text-sm"><TypeBadge type={i.itemType} /><Link to={`/items/${i.id}`} className="min-w-0 flex-1 truncate font-medium hover:text-brand-600">{i.title}</Link><StatusBadge status={i.listingStatus} /></li>))}</ul>
        </section>
        <section className="card p-5">
          <div className="flex justify-between"><h2 className="font-semibold">Recent claims</h2><Link to="/admin/claims" className="text-sm font-semibold text-brand-600 hover:underline">View all</Link></div>
          <ul className="mt-3 divide-y divide-slate-100">{(data?.recentClaims || []).length === 0 && !loading && <li className="py-6 text-sm text-slate-500">No claims yet.</li>}
            {(data?.recentClaims || []).map((c) => (
              <li key={c.id} className="flex items-center gap-2 py-2.5 text-sm"><span className="min-w-0 flex-1 truncate"><span className="font-medium">{c.claimant}</span> on {c.item}</span><StatusBadge kind="claim" status={c.claimStatus} /><span className="text-xs text-slate-400">{timeAgo(c.createdAt)}</span></li>))}</ul>
        </section>
      </div>
    </>
  );
}
