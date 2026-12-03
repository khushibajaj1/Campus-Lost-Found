import Icon from './Icon';

export default function ErrorState({ message = 'We could not load this right now.', onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-2xl border border-rose-200 bg-rose-50/60 px-6 py-12 text-center">
      <span className="mb-3 rounded-full bg-rose-100 p-3 text-rose-600"><Icon name="alert" className="h-6 w-6" /></span>
      <h3 className="text-base font-semibold text-slate-900">Something went wrong</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-600">{message}</p>
      {onRetry && <button onClick={onRetry} className="btn-secondary mt-5">Try again</button>}
    </div>
  );
}
