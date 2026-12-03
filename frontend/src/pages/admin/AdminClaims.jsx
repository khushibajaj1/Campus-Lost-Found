import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import { Table, Td } from '../../components/Table';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import ErrorState from '../../components/ErrorState';
import { SkeletonRows } from '../../components/SkeletonLoader';
import { useFetch } from '../../hooks/useFetch';
import { adminApi } from '../../services';
import { cleanParams, formatDate } from '../../utils/format';

export default function AdminClaims() {
  const [status, setStatus] = useState(''); const [page, setPage] = useState(1);
  const { data, loading, error, refetch } = useFetch(() => adminApi.claims(cleanParams({ status, page, limit: 10 })), [status, page]);
  return (
    <>
      <PageHeader title="Claims" subtitle="Every claim on the platform. Open one to see its history." />
      <select aria-label="Status" className="input mb-5 w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{['pending', 'approved', 'rejected', 'completed'].map((s) => <option key={s} value={s}>{s}</option>)}</select>
      {error ? <ErrorState message={error.message} onRetry={refetch} /> : loading ? <SkeletonRows /> : (
        <>
          <Table headers={['Item', 'Claimant', 'Listing owner', 'Status', 'Submitted', '']} empty={data.items.length === 0 ? 'No claims match.' : null}>
            {data.items.map((c) => (
              <tr key={c.id}><Td><Link to={`/items/${c.item.id}`} className="font-medium hover:text-brand-600">{c.item.title}</Link></Td><Td>{c.claimant.name}</Td><Td>{c.listingOwner.name}</Td><Td><StatusBadge kind="claim" status={c.claimStatus} /></Td><Td>{formatDate(c.createdAt)}</Td><Td><Link to={`/claims/${c.id}`} className="btn-secondary btn-sm">Open</Link></Td></tr>))}
          </Table>
          <Pagination page={data.pagination.page} pages={data.pagination.pages} total={data.pagination.total} onChange={setPage} />
        </>)}
    </>
  );
}
