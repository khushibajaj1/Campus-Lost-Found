import { Link } from 'react-router-dom';
import Icon from './Icon';
import StatusBadge, { TypeBadge } from './StatusBadge';
import { CATEGORY_LABEL } from '../constants';
import { formatDate } from '../utils/format';
import { imageUrl } from '../services/api';

export default function ItemCard({ item, layout = 'grid', footer }) {
  const img = item.images?.[0]?.url;
  const list = layout === 'list';
  return (
    <article className={`card group overflow-hidden transition-shadow hover:shadow-md ${list ? 'flex flex-col sm:flex-row' : ''}`}>
      <Link to={`/items/${item.id}`} className={`block bg-slate-100 ${list ? 'h-44 sm:h-auto sm:w-48 sm:shrink-0' : 'h-44'}`} aria-label={`View ${item.title}`} tabIndex={-1}>
        {img ? <img src={imageUrl(img)} alt={item.title} loading="lazy" className="h-full w-full object-cover" />
          : <div className="flex h-full items-center justify-center text-slate-300"><Icon name="image" className="h-10 w-10" /></div>}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <TypeBadge type={item.itemType} />
          {item.listingStatus !== 'active' && <StatusBadge status={item.listingStatus} />}
          <span className="text-xs text-slate-500">{CATEGORY_LABEL[item.category]}</span>
        </div>
        <h3 className="truncate text-base font-semibold text-slate-900"><Link to={`/items/${item.id}`} className="hover:text-brand-600">{item.title}</Link></h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.description}</p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1"><Icon name="pin" className="h-3.5 w-3.5" />{item.location}</span>
          <span className="inline-flex items-center gap-1"><Icon name="calendar" className="h-3.5 w-3.5" />{item.itemType === 'lost' ? 'Lost' : 'Found'} {formatDate(item.eventDate)}</span>
        </div>
        {footer && <div className="mt-4 border-t border-slate-100 pt-3">{footer}</div>}
      </div>
    </article>
  );
}
