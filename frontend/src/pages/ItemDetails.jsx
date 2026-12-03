import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import StatusBadge, { TypeBadge } from '../components/StatusBadge';
import ClaimForm from '../components/ClaimForm';
import ConfirmationDialog from '../components/ConfirmationDialog';
import ReportDialog from '../components/ReportDialog';
import ErrorState from '../components/ErrorState';
import { Skeleton } from '../components/SkeletonLoader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useFetch } from '../hooks/useFetch';
import { itemsApi } from '../services';
import { getErrorMessage, imageUrl } from '../services/api';
import { CATEGORY_LABEL } from '../constants';
import { formatDate } from '../utils/format';

export default function ItemDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: item, loading, error, refetch, reload } = useFetch(async () => (await itemsApi.get(id)).item, [id]);
  const [photo, setPhoto] = useState(0);
  const [claiming, setClaiming] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'returned' | 'closed' | 'delete'
  const [reporting, setReporting] = useState(false);
  const [busy, setBusy] = useState(false);

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-8"><div className="grid gap-8 md:grid-cols-2"><Skeleton className="aspect-[4/3]" /><div className="space-y-3"><Skeleton className="h-6 w-1/3" /><Skeleton className="h-9 w-3/4" /><Skeleton className="h-24" /></div></div></div>;
  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <ErrorState message={error.status === 404 ? 'This listing does not exist or is no longer available.' : error.message} onRetry={error.status === 404 ? undefined : refetch} />
        <p className="mt-4 text-center"><Link to="/browse" className="text-sm font-semibold text-brand-600 hover:underline">Back to browse</Link></p>
      </div>
    );
  }

  const isFound = item.itemType === 'found';
  const images = item.images;
  const canClaim = user && !item.isOwner && item.listingStatus === 'active' && !item.viewerClaim && user.role !== 'admin';

  const runStatus = async () => {
    setBusy(true);
    try {
      if (confirm === 'delete') { await itemsApi.remove(item.id); toast.success('Listing deleted'); navigate('/my-listings'); return; }
      await itemsApi.setStatus(item.id, confirm); toast.success('Listing updated'); setConfirm(null); reload();
    } catch (err) { toast.error(getErrorMessage(err)); setConfirm(null); } finally { setBusy(false); }
  };
  const reopen = async () => { try { await itemsApi.setStatus(item.id, 'active'); toast.success('Listing reopened'); reload(); } catch (err) { toast.error(getErrorMessage(err)); } };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-0">
      <Link to="/browse" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800"><Icon name="chevronLeft" className="h-4 w-4" />Back to browse</Link>
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            {images.length ? <img src={imageUrl(images[photo].url)} alt={item.title} className="h-full w-full object-cover" />
              : <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400"><Icon name="image" className="h-12 w-12" /><span className="text-sm">No photo provided</span></div>}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2" role="tablist" aria-label="Photos">
              {images.map((im, i) => (
                <button key={im.url} role="tab" aria-selected={i === photo} aria-label={`Photo ${i + 1}`} onClick={() => setPhoto(i)}
                  className={`h-16 w-16 overflow-hidden rounded-lg border-2 ${i === photo ? 'border-brand-600' : 'border-transparent opacity-70 hover:opacity-100'}`}><img src={imageUrl(im.url)} alt="" className="h-full w-full object-cover" /></button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2"><TypeBadge type={item.itemType} /><StatusBadge status={item.listingStatus} /><span className="text-sm text-slate-500">{CATEGORY_LABEL[item.category]}</span></div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{item.title}</h1>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex gap-2"><dt className="flex w-28 shrink-0 items-center gap-1.5 text-slate-500"><Icon name="pin" className="h-4 w-4" />Location</dt><dd className="font-medium">{item.location}</dd></div>
            <div className="flex gap-2"><dt className="flex w-28 shrink-0 items-center gap-1.5 text-slate-500"><Icon name="calendar" className="h-4 w-4" />{isFound ? 'Found on' : 'Lost on'}</dt><dd className="font-medium">{formatDate(item.eventDate)}</dd></div>
            <div className="flex gap-2"><dt className="flex w-28 shrink-0 items-center gap-1.5 text-slate-500"><Icon name="user" className="h-4 w-4" />Posted by</dt><dd className="font-medium">{item.owner.name || 'Student'} · {formatDate(item.createdAt)}</dd></div>
            {item.handoverLocation && <div className="flex gap-2"><dt className="flex w-28 shrink-0 items-center gap-1.5 text-slate-500"><Icon name="inbox" className="h-4 w-4" />Kept at</dt><dd className="font-medium">{item.handoverLocation}</dd></div>}
          </dl>
          <p className="mt-5 whitespace-pre-line text-slate-700">{item.description}</p>
          {item.additionalDetails && <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm"><p className="font-semibold text-slate-800">{isFound ? 'Private identifying details' : 'Identifying details'}</p><p className="mt-1 whitespace-pre-line text-slate-600">{item.additionalDetails}</p></div>}
          {item.hasHiddenDetails && <p className="mt-4 flex items-start gap-2 rounded-xl bg-brand-50 p-4 text-sm text-brand-900"><Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0" />The finder kept some identifying details private. Describe them in your claim to prove the item is yours.</p>}

          {item.contact && (
            <div className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900"><p className="font-semibold">Contact for handover</p><p>{item.contact.email}{item.contact.phone ? ` · ${item.contact.phone}` : ''}</p>{item.contact.note && <p>{item.contact.note}</p>}</div>
          )}

          <div className="mt-6 border-t border-slate-200 pt-6">
            {item.isOwner ? (
              <div className="flex flex-wrap gap-2">
                {['active', 'claimed'].includes(item.listingStatus) && <Link to={`/listings/${item.id}/claims`} className="btn-primary">{isFound ? 'Review claims' : 'Review responses'}</Link>}
                {!['returned', 'removed'].includes(item.listingStatus) && <Link to={`/items/${item.id}/edit`} className="btn-secondary"><Icon name="edit" className="h-4 w-4" />Edit</Link>}
                {['active', 'claimed'].includes(item.listingStatus) && <button className="btn-secondary" onClick={() => setConfirm('returned')}><Icon name="check" className="h-4 w-4" />Mark as returned</button>}
                {['active', 'claimed'].includes(item.listingStatus) && <button className="btn-secondary" onClick={() => setConfirm('closed')}>Close listing</button>}
                {item.listingStatus === 'closed' && <button className="btn-secondary" onClick={reopen}>Reopen listing</button>}
                {item.listingStatus !== 'claimed' && <button className="btn-ghost text-rose-600 hover:bg-rose-50" onClick={() => setConfirm('delete')}><Icon name="trash" className="h-4 w-4" />Delete</button>}
              </div>
            ) : !user ? (
              <div className="rounded-xl bg-slate-50 p-4 text-sm"><p className="text-slate-600">{isFound ? 'Is this yours?' : 'Did you find this item?'} Log in to {isFound ? 'submit a claim' : 'let the owner know'}.</p><div className="mt-3 flex gap-2"><Link to="/login" state={{ from: `/items/${item.id}` }} className="btn-primary btn-sm">Log in</Link><Link to="/register" className="btn-secondary btn-sm">Sign up</Link></div></div>
            ) : item.viewerClaim ? (
              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-4 text-sm"><span>Your {isFound ? 'claim' : 'response'}:</span><StatusBadge kind="claim" status={item.viewerClaim.claimStatus} /><Link to={`/claims/${item.viewerClaim.id}`} className="font-semibold text-brand-600 hover:underline">View details</Link></div>
            ) : canClaim ? (
              claiming ? <ClaimForm item={item} onCancel={() => setClaiming(false)} onSubmitted={() => { toast.success(isFound ? 'Claim submitted' : 'Response sent'); setClaiming(false); reload(); }} />
                : <button className="btn-primary" onClick={() => setClaiming(true)}>{isFound ? 'This is mine: submit a claim' : 'I found this item'}</button>
            ) : user.role !== 'admin' ? <p className="text-sm text-slate-500">This listing is no longer accepting claims.</p> : null}
            {user && !item.isOwner && <button className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-600" onClick={() => setReporting(true)}><Icon name="flag" className="h-3.5 w-3.5" />Report this listing</button>}
          </div>
        </div>
      </div>

      <ConfirmationDialog open={Boolean(confirm)} busy={busy} danger={confirm === 'delete'} onConfirm={runStatus} onCancel={() => setConfirm(null)}
        title={{ returned: 'Mark as returned?', closed: 'Close this listing?', delete: 'Delete this listing?' }[confirm]}
        message={{ returned: 'The listing will be marked as recovered and any open claims will be settled.', closed: 'It will be hidden from browsing and open claims will be rejected. You can reopen it later.', delete: 'This permanently deletes the listing, its photos and its claims.' }[confirm]}
        confirmLabel={{ returned: 'Mark as returned', closed: 'Close listing', delete: 'Delete' }[confirm]} />
      <ReportDialog open={reporting} itemId={item.id} onClose={() => setReporting(false)} />
    </div>
  );
}
