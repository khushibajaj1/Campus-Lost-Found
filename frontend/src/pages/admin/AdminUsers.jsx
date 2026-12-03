import { useState } from 'react';
import PageHeader from '../../components/PageHeader';
import SearchBar from '../../components/SearchBar';
import { Table, Td } from '../../components/Table';
import { Badge } from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import ErrorState from '../../components/ErrorState';
import { SkeletonRows } from '../../components/SkeletonLoader';
import ConfirmationDialog from '../../components/ConfirmationDialog';
import { useDebounce } from '../../hooks/useDebounce';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../services';
import { getErrorMessage } from '../../services/api';
import { cleanParams, formatDate } from '../../utils/format';

export default function AdminUsers() {
  const [q, setQ] = useState(''); const [isActive, setActive] = useState(''); const [page, setPage] = useState(1);
  const dq = useDebounce(q, 400);
  const toast = useToast();
  const [target, setTarget] = useState(null);
  const { data, loading, error, refetch, reload } = useFetch(() => adminApi.users(cleanParams({ q: dq.trim(), isActive, page, limit: 10 })), [dq, isActive, page]);

  const apply = async () => {
    try { await adminApi.setUserStatus(target.id, !target.isActive); toast.success(target.isActive ? 'Account suspended' : 'Account reactivated'); reload(); }
    catch (err) { toast.error(getErrorMessage(err)); } finally { setTarget(null); }
  };

  return (
    <>
      <PageHeader title="Users" subtitle="Search accounts and suspend misuse. Suspended users are signed out immediately." />
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto]">
        <SearchBar value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search by name or email" />
        <select aria-label="Account status" className="input" value={isActive} onChange={(e) => { setActive(e.target.value); setPage(1); }}><option value="">All accounts</option><option value="true">Active</option><option value="false">Suspended</option></select>
      </div>
      {error ? <ErrorState message={error.message} onRetry={refetch} /> : loading ? <SkeletonRows /> : (
        <>
          <Table headers={['Name', 'Email', 'Role', 'Listings', 'Joined', 'Status', '']} empty={data.items.length === 0 ? 'No users match.' : null}>
            {data.items.map((u) => (
              <tr key={u.id}><Td className="font-medium text-slate-900">{u.name}</Td><Td>{u.email}</Td><Td>{u.role}</Td><Td>{u.listings}</Td><Td>{formatDate(u.createdAt)}</Td>
                <Td>{u.isActive ? <Badge tone="emerald">Active</Badge> : <Badge tone="rose">Suspended</Badge>}</Td>
                <Td>{u.role !== 'admin' && <button className={`${u.isActive ? 'btn-secondary' : 'btn-primary'} btn-sm`} onClick={() => setTarget(u)}>{u.isActive ? 'Suspend' : 'Reactivate'}</button>}</Td></tr>))}
          </Table>
          <Pagination page={data.pagination.page} pages={data.pagination.pages} total={data.pagination.total} onChange={setPage} />
        </>)}
      <ConfirmationDialog open={Boolean(target)} danger={target?.isActive} title={target?.isActive ? 'Suspend this account?' : 'Reactivate this account?'}
        message={target?.isActive ? `${target?.name} will be signed out and unable to log in.` : `${target?.name} will be able to log in again.`}
        confirmLabel={target?.isActive ? 'Suspend' : 'Reactivate'} onConfirm={apply} onCancel={() => setTarget(null)} />
    </>
  );
}
