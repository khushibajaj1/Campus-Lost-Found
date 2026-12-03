import Icon from './Icon';

export default function SearchBar({ value, onChange, placeholder = 'Search by item, description, category or place' }) {
  return (
    <div className="relative">
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        aria-label="Search listings" className="input pl-9" />
    </div>
  );
}
