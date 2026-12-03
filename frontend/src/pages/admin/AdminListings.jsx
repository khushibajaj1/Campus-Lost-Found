import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import SearchBar from '../../components/SearchBar';
import { Table, Td } from '../../components/Table';
import StatusBadge, { TypeBadge } from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import ErrorState from '../../components/ErrorState';
import { SkeletonRows } from '../../components/SkeletonLoader';
import ConfirmationDialog from '../../components/ConfirmationDialog';
import { useDebounce } from '../../hooks/useDebounce';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { adminApi, itemsApi } from '../../services';
import { getErrorMessage } from '../../services/api';
import { cleanParams, formatDate } from '../../utils/format';

export default function AdminListings() {
  const [q, setQ] = useState(''); const [itemType, setType] = useState(''); const [status, setStatus] = useState(''); const [page, setPage] = useState(1);
  const dq = useDebounce(q, 400);
  const toast = useToast();
  const [target, setTarget] = useState(null);
  const { data, loading, error, refetch, reload } = useFetch(() => adminApi.items(cleanParams({ q: dq.trim(), itemType, status, page, limit: 10 })), [dq, itemType, status, page]);

  const apply = async () => {
    try { await itemsApi.setStatus(target.item.id, target.to, 'Moderator action'); toast.success(target.to === 'removed' ? 'Listing removed' : 'Listing restored'); reload(); }
    catch (err) { toast.error(getErrorMessage(err)); } finally { setTarget(null); }
  };

  return (
    <>
      <PageHeader title="Listings" subtitle="Review every listing and remove anything inappropriate." />
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <SearchBar value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search listings" />
        <select aria-label="Type" className="input" value={itemType} onChange={(e) => { setType(e.target.value); setPage(1); }}><option value="">All types</option><option value="lost">Lost</option><option value="found">Found</option></select>
        <select aria-label="Status" className="input" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{['active', 'claimed', 'returned', 'closed', 'removed'].map((s) => <option key={s} value={s}>{s}</option>)}</select>
      </div>
      {error ? <ErrorState message={error.message} onRetry={refetch} /> : loading ? <SkeletonRows /> : (
        <>
          <Table headers={['Listing', 'Type', 'Status', 'Posted by', 'Posted', 'Actions']} empty={data.items.length === 0 ? 'No listings match.' : null}>
            {data.items.map((i) => (
              <tr key={i.id}>
                <Td><Link to={`/items/${i.id}`} className="font-medium text-slate-900 hover:text-brand-600">{i.title}</Link></Td>
                <Td><TypeBadge type={i.itemType} /></Td><Td><StatusBadge status={i.listingStatus} /></Td>
                <Td>{i.owner?.name}</Td><Td>{formatDate(i.createdAt)}</Td>
                <Td>{i.listingStatus === 'removed' ? <button className="btn-secondary btn-sm" onClick={() => setTarget({ item: i, to: 'active' })}>Restore</button> : <button className="btn-danger btn-sm" onClick={() => setTarget({ item: i, to: 'removed' })}>Remove</button>}</Td>
              </tr>))}
          </Table>
          <Pagination page={data.pagination.page} pages={data.pagination.pages} total={data.pagination.total} onChange={setPage} />
        </>)}
      <ConfirmationDialog open={Boolean(target)} danger={target?.to === 'removed'} title={target?.to === 'removed' ? 'Remove this listing?' : 'Restore this listing?'}
        message={target?.to === 'removed' ? `"${target?.item.title}" will be hidden and its open claims rejected.` : `"${target?.item.title}" will become active again.`}
        confirmLabel={target?.to === 'removed' ? 'Remove' : 'Restore'} onConfirm={apply} onCancel={() => setTarget(null)} />
    </>
  );
}
