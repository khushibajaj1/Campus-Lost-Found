import { CATEGORIES, LOCATIONS } from '../constants';

const SORTS = [
  { value: 'newest', label: 'Recently posted' },
  { value: 'oldest', label: 'Oldest posted' },
  { value: 'event', label: 'Recently lost or found' },
];

export const FILTER_KEYS = ['itemType', 'category', 'location', 'status', 'dateFrom', 'dateTo'];

export default function ItemFilters({ values, onChange, onClear }) {
  const set = (key) => (e) => onChange({ [key]: e.target.value });
  const active = FILTER_KEYS.some((k) => values[k]);
  return (
    <section aria-label="Filters" className="card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">Filters</h2>
        <button type="button" onClick={onClear} disabled={!active} className="text-xs font-semibold text-brand-600 hover:underline disabled:text-slate-400 disabled:no-underline">Clear filters</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <Sel label="Type" value={values.itemType} onChange={set('itemType')} options={[['', 'Lost and found'], ['lost', 'Lost items'], ['found', 'Found items']]} />
        <Sel label="Category" value={values.category} onChange={set('category')} options={[['', 'All categories'], ...CATEGORIES.map((c) => [c.value, c.label])]} />
        <Sel label="Campus location" value={values.location} onChange={set('location')} options={[['', 'Anywhere on campus'], ...LOCATIONS.map((l) => [l, l])]} />
        <Sel label="Listing status" value={values.status || 'active'} onChange={set('status')} options={[['active', 'Active'], ['claimed', 'Claim in progress'], ['returned', 'Returned']]} />
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label" htmlFor="df">From</label><input id="df" type="date" className="input" value={values.dateFrom || ''} onChange={set('dateFrom')} /></div>
          <div><label className="label" htmlFor="dt">To</label><input id="dt" type="date" className="input" value={values.dateTo || ''} onChange={set('dateTo')} /></div>
        </div>
        <Sel label="Sort by" value={values.sort || 'newest'} onChange={set('sort')} options={SORTS.map((s) => [s.value, s.label])} />
      </div>
    </section>
  );
}

function Sel({ label, value, onChange, options }) {
  const id = `flt-${label.replace(/\W+/g, '').toLowerCase()}`;
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <select id={id} className="input" value={value || ''} onChange={onChange}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}
