import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import { Table, Td } from '../../components/Table';
import StatusBadge, { TypeBadge } from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import ErrorState from '../../components/ErrorState';
import { SkeletonRows } from '../../components/SkeletonLoader';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../services';
import { getErrorMessage } from '../../services/api';
import { cleanParams, formatDate } from '../../utils/format';
import { REPORT_REASONS } from '../../constants';

const REASON = Object.fromEntries(REPORT_REASONS.map((r) => [r.value, r.label]));

export default function AdminReports() {
  const [status, setStatus] = useState('open'); const [page, setPage] = useState(1);
  const toast = useToast();
  const { data, loading, error, refetch, reload } = useFetch(() => adminApi.reports(cleanParams({ status, page, limit: 10 })), [status, page]);

  const act = async (id, body, msg) => {
    try { await adminApi.updateReport(id, body); toast.success(msg); reload(); } catch (err) { toast.error(getErrorMessage(err)); }
  };

  return (
    <>
      <PageHeader title="Reports" subtitle="Listings flagged by students. Dismiss, mark reviewed, or remove the listing." />
      <select aria-label="Status" className="input mb-5 w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All reports</option>{['open', 'reviewed', 'dismissed', 'action_taken'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select>
      {error ? <ErrorState message={error.message} onRetry={refetch} /> : loading ? <SkeletonRows /> : (
        <>
          <Table headers={['Listing', 'Reason', 'Reported by', 'Date', 'Status', 'Actions']} empty={data.items.length === 0 ? 'No reports here. Nice and quiet.' : null}>
            {data.items.map((r) => (
              <tr key={r.id}>
                <Td>{r.item ? <div className="flex items-center gap-2"><TypeBadge type={r.item.itemType} /><Link to={`/items/${r.item.id}`} className="font-medium hover:text-brand-600">{r.item.title}</Link></div> : 'Deleted listing'}</Td>
                <Td><p>{REASON[r.reason]}</p>{r.description && <p className="max-w-xs truncate text-xs text-slate-500" title={r.description}>{r.description}</p>}</Td>
                <Td>{r.reporter?.name}</Td><Td>{formatDate(r.createdAt)}</Td><Td><StatusBadge kind="report" status={r.status} /></Td>
                <Td>{r.status === 'open' && (
                  <div className="flex flex-wrap gap-2">
                    <button className="btn-secondary btn-sm" onClick={() => act(r.id, { status: 'dismissed' }, 'Report dismissed')}>Dismiss</button>
                    <button className="btn-secondary btn-sm" onClick={() => act(r.id, { status: 'reviewed' }, 'Marked as reviewed')}>Reviewed</button>
                    {r.item && r.item.listingStatus !== 'removed' && <button className="btn-danger btn-sm" onClick={() => act(r.id, { status: 'action_taken', removeItem: true }, 'Listing removed')}>Remove listing</button>}
                  </div>)}</Td>
              </tr>))}
          </Table>
          <Pagination page={data.pagination.page} pages={data.pagination.pages} total={data.pagination.total} onChange={setPage} />
        </>)}
    </>
  );
}
