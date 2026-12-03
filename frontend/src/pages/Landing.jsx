import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import { TypeBadge } from '../components/StatusBadge';
import { useFetch } from '../hooks/useFetch';
import { itemsApi } from '../services';
import { timeAgo } from '../utils/format';

const STEPS = [
  { title: 'Report it', text: 'Post what you lost or found with a photo, the place and the date.' },
  { title: 'Get matched', text: 'Search and filters surface likely matches. Owners prove it with details only they know.' },
  { title: 'Hand it back', text: 'Approve a claim, arrange the handover, and mark the item returned.' },
];

export default function Landing() {
  const { data, loading } = useFetch(() => itemsApi.list({ limit: 5, sort: 'newest' }), []);
  const items = data?.items || [];
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:py-24">
        <div>
          <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl">Lost something on campus? Someone may already be holding it.</h1>
          <p className="mt-5 max-w-xl text-lg text-slate-600">One searchable place for every lost and found item at your college, with a verified handover so belongings reach the right person.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="btn-primary px-5 py-3 text-base">Create free account</Link>
            <Link to="/browse" className="btn-secondary px-5 py-3 text-base">Browse listings</Link>
          </div>
        </div>
        <aside aria-label="Recently posted items" className="card p-2 shadow-sm">
          <p className="px-4 pb-2 pt-3 text-sm font-semibold text-slate-900">Posted on campus lately</p>
          <ul className="divide-y divide-slate-100">
            {loading && Array.from({ length: 4 }, (_, i) => <li key={i} className="h-14 animate-pulse px-4 py-3"><div className="h-full rounded bg-slate-100" /></li>)}
            {!loading && items.length === 0 && <li className="px-4 py-8 text-center text-sm text-slate-500">Nothing posted yet. Be the first to report an item.</li>}
            {items.map((it) => (
              <li key={it.id}>
                <Link to={`/items/${it.id}`} className="flex items-center gap-3 rounded-xl px-4 py-3 hover:bg-slate-50">
                  <TypeBadge type={it.itemType} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-900">{it.title}</span><span className="block truncate text-xs text-slate-500">{it.location}</span></span>
                  <span className="shrink-0 text-xs text-slate-400">{timeAgo(it.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">How it works</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">{i + 1}</span>
                <div><h3 className="font-semibold text-slate-900">{s.title}</h3><p className="mt-1 text-sm text-slate-600">{s.text}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:px-6 md:grid-cols-3">
        {[['lock', 'Private by design', 'Emails and phone numbers stay hidden until a claim is approved. Identifying details on found items are never public.'],
          ['shield', 'Verified handovers', 'Owners review claims, approve one, and mark the item returned, so every recovery has a record.'],
          ['search', 'Find it fast', 'Search by name, place or category and filter by date to narrow thousands of posts to a few.']].map(([icon, t, d]) => (
          <div key={t} className="card p-5"><Icon name={icon} className="h-6 w-6 text-brand-600" /><h3 className="mt-3 font-semibold text-slate-900">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></div>
        ))}
      </section>
    </>
  );
}
