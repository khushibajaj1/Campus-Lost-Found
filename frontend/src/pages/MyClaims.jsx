import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import ClaimCard from '../components/ClaimCard';
import { SkeletonRows } from '../components/SkeletonLoader';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { useFetch } from '../hooks/useFetch';
import { claimsApi } from '../services';
import { cleanParams } from '../utils/format';

export default function MyClaims() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error, refetch } = useFetch(() => claimsApi.mine(cleanParams({ status, page, limit: 8 })), [status, page]);
  return (
    <>
      <PageHeader title="My claims" subtitle="Track the claims and responses you have sent." />
      <select aria-label="Filter by status" className="input mb-5 w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
        <option value="">All statuses</option>{['pending', 'approved', 'rejected', 'completed'].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
      </select>
      {error ? <ErrorState message={error.message} onRetry={refetch} />
        : loading ? <SkeletonRows rows={3} />
        : data.items.length === 0 ? <EmptyState icon="inbox" title="No claims yet" message="When you claim a found item, you can follow its progress here." action={<Link to="/browse?itemType=found" className="btn-primary">Browse found items</Link>} />
        : (
          <>
            <div className="space-y-4">{data.items.map((c) => <ClaimCard key={c.id} claim={c} showHistory actions={<Link to={`/claims/${c.id}`} className="btn-secondary btn-sm">View details</Link>} />)}</div>
            <Pagination page={data.pagination.page} pages={data.pagination.pages} total={data.pagination.total} onChange={setPage} />
          </>
        )}
    </>
  );
}
