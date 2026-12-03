import { forwardRef } from 'react';

// Label + control + error, wired for accessibility
const Field = forwardRef(function Field({ label, error, hint, as = 'input', className = '', id, children, ...rest }, ref) {
  const fid = id || `f-${label?.toLowerCase().replace(/\W+/g, '-')}`;
  const Tag = as;
  return (
    <div className={className}>
      <label htmlFor={fid} className="label">{label}</label>
      <Tag id={fid} ref={ref} aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${fid}-err` : undefined}
        className={`input ${error ? 'input-error' : ''}`} {...rest}>{children}</Tag>
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p id={`${fid}-err`} className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
});
export default Field;
