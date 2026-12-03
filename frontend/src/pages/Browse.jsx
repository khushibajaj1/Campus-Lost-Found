import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import SearchBar from '../components/SearchBar';
import ItemFilters, { FILTER_KEYS } from '../components/ItemFilters';
import ItemGrid from '../components/ItemGrid';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import Icon from '../components/Icon';
import { useDebounce } from '../hooks/useDebounce';
import { useFetch } from '../hooks/useFetch';
import { itemsApi } from '../services';
import { cleanParams } from '../utils/format';

const LIMIT = 9;

export default function Browse() {
  // Filters live in the URL: shareable links and a working back button.
  const [params, setParams] = useSearchParams();
  const [layout, setLayout] = useState('grid');
  const [search, setSearch] = useState(params.get('q') || '');
  const debounced = useDebounce(search, 400);

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: undefined, ...patch }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };
  // Push the debounced text into the URL (and therefore into the API call)
  useEffect(() => { if ((params.get('q') || '') !== debounced.trim()) update({ q: debounced.trim() }); }, [debounced]);

  const query = cleanParams({ q: params.get('q'), page: Number(params.get('page')) || 1, limit: LIMIT, sort: params.get('sort'), ...Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k)])) });
  const { data, loading, error, refetch } = useFetch(() => itemsApi.list(query), [params.toString()]);

  const values = Object.fromEntries([...FILTER_KEYS, 'sort'].map((k) => [k, params.get(k) || '']));
  const clear = () => { setSearch(''); setParams(new URLSearchParams()); };
  const hasQuery = Boolean(params.get('q')) || FILTER_KEYS.some((k) => params.get(k));

  return (
    <>
      <PageHeader title="Browse lost & found" subtitle="Search everything posted on campus. Found your item? Open it and submit a claim."
        actions={<div className="hidden rounded-lg border border-slate-300 bg-white p-0.5 sm:flex" role="group" aria-label="Layout">
          {[['grid', 'grid'], ['list', 'list']].map(([name, icon]) => (
            <button key={name} onClick={() => setLayout(name)} aria-pressed={layout === name} aria-label={`${name} layout`} className={`rounded-md p-1.5 ${layout === name ? 'bg-brand-50 text-brand-700' : 'text-slate-500'}`}><Icon name={icon} className="h-4 w-4" /></button>
          ))}
        </div>} />
      <div className="grid gap-6 lg:grid-cols-[17rem_1fr]">
        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <SearchBar value={search} onChange={setSearch} />
          <ItemFilters values={values} onChange={update} onClear={() => { const n = new URLSearchParams(); if (params.get('q')) n.set('q', params.get('q')); setParams(n); }} />
        </div>
        <section aria-live="polite">
          {error ? <ErrorState message={error.message} onRetry={refetch} />
            : !loading && data.items.length === 0 ? (
              <EmptyState icon="search" title={hasQuery ? 'No items match your search' : 'No items posted yet'}
                message={hasQuery ? 'Try fewer filters or a different keyword.' : 'Be the first to post an item.'}
                action={hasQuery ? <button className="btn-secondary" onClick={clear}>Clear search and filters</button> : <Link to="/report/lost" className="btn-primary">Report an item</Link>} />
            ) : (
              <>
                <ItemGrid items={data?.items || []} loading={loading} layout={layout} count={6} />
                {data && <Pagination page={data.pagination.page} pages={data.pagination.pages} total={data.pagination.total} onChange={(p) => { update({ page: p > 1 ? String(p) : '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
              </>
            )}
        </section>
      </div>
    </>
  );
}
