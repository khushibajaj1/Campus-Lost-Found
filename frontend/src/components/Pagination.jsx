import Icon from './Icon';

export default function Pagination({ page, pages, total, onChange }) {
  if (!pages || pages <= 1) return total ? <p className="mt-6 text-center text-xs text-slate-500">{total} result{total === 1 ? '' : 's'}</p> : null;
  const nums = [];
  for (let p = 1; p <= pages; p++) if (p === 1 || p === pages || Math.abs(p - page) <= 1) nums.push(p);
  return (
    <nav className="mt-8 flex flex-col items-center gap-3" aria-label="Pagination">
      <div className="flex items-center gap-1">
        <button className="btn-secondary btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><Icon name="chevronLeft" className="h-4 w-4" /></button>
        {nums.map((p, i) => (
          <span key={p} className="flex items-center">
            {i > 0 && nums[i - 1] !== p - 1 && <span className="px-1 text-slate-400">…</span>}
            <button onClick={() => onChange(p)} aria-current={p === page ? 'page' : undefined}
              className={`inline-flex min-w-8 items-center justify-center rounded-lg px-3 py-1.5 text-xs font-semibold ${p === page ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{p}</button>
          </span>
        ))}
        <button className="btn-secondary btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><Icon name="chevronRight" className="h-4 w-4" /></button>
      </div>
      <p className="text-xs text-slate-500">Page {page} of {pages} · {total} results</p>
    </nav>
  );
}
