import ItemCard from './ItemCard';
import { SkeletonCard } from './SkeletonLoader';

export default function ItemGrid({ items, loading, layout = 'grid', count = 6 }) {
  const cls = layout === 'list' ? 'space-y-4' : 'grid gap-5 sm:grid-cols-2 xl:grid-cols-3';
  if (loading) return <div className={cls}>{Array.from({ length: count }, (_, i) => <SkeletonCard key={i} />)}</div>;
  return <div className={cls}>{items.map((it) => <ItemCard key={it.id} item={it} layout={layout} />)}</div>;
}
