import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row">
        <p>Campus Lost &amp; Found. Helping belongings find their way home.</p>
        <nav className="flex gap-4"><Link to="/browse" className="hover:text-slate-800">Browse</Link><Link to="/register" className="hover:text-slate-800">Join</Link></nav>
      </div>
    </footer>
  );
}
