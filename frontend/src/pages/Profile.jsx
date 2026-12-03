import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import PageHeader from '../components/PageHeader';
import Field from '../components/Field';
import { profileSchema, changePasswordSchema } from '../schemas';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authApi } from '../services';
import { getErrorMessage, getFieldErrors } from '../services/api';
import { formatDate } from '../utils/format';

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [pwError, setPwError] = useState('');

  const p = useForm({ resolver: zodResolver(profileSchema), defaultValues: { name: user.name, phone: user.profile?.phone || '', department: user.profile?.department || '', year: user.profile?.year || '' } });
  const w = useForm({ resolver: zodResolver(changePasswordSchema) });

  const saveProfile = async (values) => {
    try { const d = await authApi.updateProfile(values); setUser(d.user); toast.success('Profile updated'); }
    catch (err) { Object.entries(getFieldErrors(err)).forEach(([f, message]) => p.setError(f, { message })); toast.error(getErrorMessage(err)); }
  };
  const savePassword = async (values) => {
    setPwError('');
    try { await authApi.changePassword(values); toast.success('Password changed'); w.reset(); }
    catch (err) { setPwError(getErrorMessage(err)); }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Profile" subtitle={`${user.email} · ${user.role === 'admin' ? 'Administrator' : 'Student'} · Joined ${formatDate(user.createdAt)}`} />
      <form onSubmit={p.handleSubmit(saveProfile)} noValidate className="card mb-6 space-y-4 p-5 sm:p-6" aria-label="Profile form">
        <h2 className="font-semibold">Your details</h2>
        <Field label="Full name" error={p.formState.errors.name?.message} {...p.register('name')} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Phone" hint="Shared only after you approve a claim." error={p.formState.errors.phone?.message} {...p.register('phone')} />
          <Field label="Department" {...p.register('department')} />
          <Field label="Year" {...p.register('year')} />
        </div>
        <button className="btn-primary" disabled={p.formState.isSubmitting}>{p.formState.isSubmitting ? 'Saving…' : 'Save changes'}</button>
      </form>
      <form onSubmit={w.handleSubmit(savePassword)} noValidate className="card space-y-4 p-5 sm:p-6" aria-label="Change password form">
        <h2 className="font-semibold">Change password</h2>
        <Field label="Current password" type="password" autoComplete="current-password" error={w.formState.errors.currentPassword?.message} {...w.register('currentPassword')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="New password" type="password" autoComplete="new-password" error={w.formState.errors.newPassword?.message} {...w.register('newPassword')} />
          <Field label="Confirm new password" type="password" autoComplete="new-password" error={w.formState.errors.confirmPassword?.message} {...w.register('confirmPassword')} />
        </div>
        {pwError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{pwError}</p>}
        <button className="btn-primary" disabled={w.formState.isSubmitting}>{w.formState.isSubmitting ? 'Updating…' : 'Update password'}</button>
      </form>
    </div>
  );
}
