import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { TypeBadge } from './StatusBadge';
import { formatDate, formatDateTime } from '../utils/format';
import { imageUrl } from '../services/api';

export default function ClaimCard({ claim, actions, showItem = true, showClaimant = false, showHistory = false }) {
  const { item } = claim;
  return (
    <article className="card p-4">
      <div className="flex gap-4">
        {showItem && (
          <Link to={`/items/${item.id}`} className="hidden h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:block" tabIndex={-1} aria-hidden="true">
            {item.image && <img src={imageUrl(item.image)} alt="" className="h-full w-full object-cover" />}
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge kind="claim" status={claim.claimStatus} />
            {item.itemType && <TypeBadge type={item.itemType} />}
            <span className="text-xs text-slate-500">{claim.kind === 'ownership' ? 'Ownership claim' : 'Found response'} · {formatDate(claim.createdAt)}</span>
          </div>
          {showItem && item.title && <h3 className="mt-1.5 truncate font-semibold text-slate-900"><Link to={`/items/${item.id}`} className="hover:text-brand-600">{item.title}</Link></h3>}
          {showClaimant && <p className="mt-1 text-sm font-medium text-slate-800">From {claim.claimant.name}</p>}
          <p className="mt-1 text-sm text-slate-600">{claim.message}</p>
          {claim.verificationDetails && (
            <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700"><span className="font-semibold">Identifying details: </span>{claim.verificationDetails}</p>
          )}
          {claim.contact && (
            <div className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
              <p className="font-semibold">Contact for handover</p>
              <p>{claim.contact.email}{claim.contact.phone ? ` · ${claim.contact.phone}` : ''}</p>
              {claim.contact.note && <p className="text-emerald-800">{claim.contact.note}</p>}
            </div>
          )}
          {showHistory && claim.statusHistory?.length > 0 && (
            <ol className="mt-3 space-y-1 border-l-2 border-slate-200 pl-3 text-xs text-slate-500">
              {claim.statusHistory.map((h, i) => (
                <li key={i}><span className="font-semibold capitalize text-slate-700">{h.status}</span> · {formatDateTime(h.at)}{h.note ? ` · ${h.note}` : ''}</li>
              ))}
            </ol>
          )}
          {actions && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
        </div>
      </div>
    </article>
  );
}
