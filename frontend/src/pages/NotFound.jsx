import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center px-4 text-center">
      <div>
        <p className="text-5xl font-extrabold text-brand-600">404</p>
        <h1 className="mt-3 text-xl font-bold text-slate-900">This page wandered off</h1>
        <p className="mt-1 text-sm text-slate-500">Even we cannot find it. Check the address or head back.</p>
        <Link to="/" className="btn-primary mt-6">Go to home</Link>
      </div>
    </div>
  );
}
