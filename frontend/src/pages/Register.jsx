import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Field from '../components/Field';
import { Logo } from '../components/Navbar';
import { registerSchema } from '../schemas';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../services/api';

export default function Register() {
  const { register: signUp } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, setError: setFieldError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(registerSchema) });

  const submit = async (values) => {
    setError('');
    try { await signUp(values); navigate('/dashboard', { replace: true }); }
    catch (err) {
      Object.entries(getFieldErrors(err)).forEach(([f, message]) => setFieldError(f, { message }));
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <div className="card p-6 sm:p-8">
          <h1 className="text-xl font-bold text-slate-900">Create your account</h1>
          <p className="mt-1 text-sm text-slate-500">Use your college email so others know you are a student.</p>
          <form onSubmit={handleSubmit(submit)} noValidate className="mt-6 space-y-4">
            <Field label="Full name" autoComplete="name" error={errors.name?.message} {...register('name')} />
            <Field label="College email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
            <Field label="Password" type="password" autoComplete="new-password" hint="8+ characters with upper and lower case letters and a number." error={errors.password?.message} {...register('password')} />
            <Field label="Confirm password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
            {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{error}</p>}
            <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Creating account…' : 'Create account'}</button>
          </form>
          <p className="mt-5 text-center text-sm text-slate-500">Already registered? <Link to="/login" className="font-semibold text-brand-600 hover:underline">Log in</Link></p>
        </div>
      </div>
    </div>
  );
}
