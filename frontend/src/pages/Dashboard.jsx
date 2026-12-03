import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import ItemCard from '../components/ItemCard';
import ClaimCard from '../components/ClaimCard';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import { Skeleton, SkeletonCard } from '../components/SkeletonLoader';
import { NotificationRow } from '../components/NotificationPanel';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../hooks/useFetch';
import { itemsApi } from '../services';

function Stat({ label, value, to, loading }) {
  return (
    <Link to={to} className="card block p-4 transition-shadow hover:shadow-md">
      <p className="text-sm text-slate-500">{label}</p>
      {loading ? <Skeleton className="mt-2 h-7 w-12" /> : <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>}
    </Link>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error, refetch } = useFetch(() => itemsApi.dashboard(), []);
  const s = data?.stats;
  return (
    <>
      <PageHeader title={`Welcome back, ${user.name.split(' ')[0]}`} subtitle="Here is what is happening on campus today."
        actions={<><Link to="/report/lost" className="btn-primary"><Icon name="plus" className="h-4 w-4" />Report lost item</Link><Link to="/report/found" className="btn-secondary"><Icon name="plus" className="h-4 w-4" />Report found item</Link></>} />
      {error ? <ErrorState message={error.message} onRetry={refetch} /> : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat loading={loading} label="Active lost items" value={s?.activeLost} to="/browse?itemType=lost" />
            <Stat loading={loading} label="Active found items" value={s?.activeFound} to="/browse?itemType=found" />
            <Stat loading={loading} label="My listings" value={s?.myListings} to="/my-listings" />
            <Stat loading={loading} label="Claims awaiting my review" value={s?.pendingForMe} to="/my-listings" />
          </div>

          <section className="mt-8">
            <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold">Recently posted</h2><Link to="/browse" className="text-sm font-semibold text-brand-600 hover:underline">View all</Link></div>
            {loading ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <SkeletonCard key={i} />)}</div>
              : data.recentItems.length === 0 ? <EmptyState icon="tag" title="No listings yet" message="Be the first to post an item." />
              : <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data.recentItems.slice(0, 3).map((it) => <ItemCard key={it.id} item={it} />)}</div>}
          </section>

          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <section>
              <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold">My claim requests</h2><Link to="/my-claims" className="text-sm font-semibold text-brand-600 hover:underline">View all</Link></div>
              {loading ? <Skeleton className="h-28" /> : data.myClaims.length === 0
                ? <EmptyState icon="inbox" title="No claims yet" message="Found something that looks like yours? Submit a claim from its page." />
                : <div className="space-y-3">{data.myClaims.map((c) => <ClaimCard key={c.id} claim={c} />)}</div>}
            </section>
            <section>
              <h2 className="mb-3 text-lg font-semibold">Recent activity</h2>
              <div className="card divide-y divide-slate-100 overflow-hidden">
                {loading ? <Skeleton className="h-28 rounded-none" /> : data.activity.length === 0
                  ? <p className="px-4 py-10 text-center text-sm text-slate-500">Activity on your listings and claims will show up here.</p>
                  : data.activity.map((n) => <NotificationRow key={n.id} n={n} />)}
              </div>
            </section>
          </div>
        </>
      )}
    </>
  );
}
