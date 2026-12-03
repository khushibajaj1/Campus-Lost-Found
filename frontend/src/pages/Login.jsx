import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Field from '../components/Field';
import { Logo } from '../components/Navbar';
import { loginSchema } from '../schemas';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

const SHOW_DEMO = import.meta.env.VITE_SHOW_DEMO !== 'false';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(loginSchema) });

  const submit = async (values) => {
    setError('');
    try {
      const user = await login(values);
      navigate(location.state?.from || (user.role === 'admin' ? '/admin' : '/dashboard'), { replace: true });
    } catch (err) { setError(getErrorMessage(err)); }
  };
  const fill = (email, password) => { setValue('email', email); setValue('password', password); };

  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <div className="card p-6 sm:p-8">
          <h1 className="text-xl font-bold text-slate-900">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-500">Log in to report, search and recover items.</p>
          <form onSubmit={handleSubmit(submit)} noValidate className="mt-6 space-y-4">
            <Field label="College email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
            <Field label="Password" type="password" autoComplete="current-password" error={errors.password?.message} {...register('password')} />
            {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{error}</p>}
            <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Logging in…' : 'Log in'}</button>
          </form>
          <p className="mt-5 text-center text-sm text-slate-500">New here? <Link to="/register" className="font-semibold text-brand-600 hover:underline">Create an account</Link></p>
        </div>
        {SHOW_DEMO && (
          <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">
            <p className="font-semibold">Demo accounts</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="btn-secondary btn-sm" onClick={() => fill('aarav@campus.edu', 'Student@123')}>Use student account</button>
              <button type="button" className="btn-secondary btn-sm" onClick={() => fill('admin@campus.edu', 'Admin@12345')}>Use admin account</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
