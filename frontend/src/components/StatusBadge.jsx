import { LISTING_STATUS, CLAIM_STATUS, REPORT_STATUS } from '../constants';

const TONES = {
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  brand: 'bg-brand-50 text-brand-700 ring-brand-200',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
  teal: 'bg-teal-50 text-teal-800 ring-teal-200',
};
const MAPS = { listing: LISTING_STATUS, claim: CLAIM_STATUS, report: REPORT_STATUS };

export function Badge({ tone = 'slate', children }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TONES[tone]}`}>{children}</span>;
}

export default function StatusBadge({ status, kind = 'listing' }) {
  const s = MAPS[kind][status] || { label: status, tone: 'slate' };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

// Lost = rose, Found = teal: the one colour distinction users learn first
export function TypeBadge({ type }) {
  return <Badge tone={type === 'lost' ? 'rose' : 'teal'}>{type === 'lost' ? 'Lost' : 'Found'}</Badge>;
}
