import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Field from './Field';
import { claimSchema } from '../schemas';
import { claimsApi } from '../services';
import { getErrorMessage, getFieldErrors } from '../services/api';

export default function ClaimForm({ item, onSubmitted, onCancel }) {
  const isFound = item.itemType === 'found';
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(claimSchema) });

  const submit = async (values) => {
    setServerError('');
    try {
      const data = await claimsApi.create({ itemId: item.id, ...values });
      onSubmitted?.(data.claim);
    } catch (err) {
      Object.entries(getFieldErrors(err)).forEach(([f, message]) => setError(f, { message }));
      setServerError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4" aria-label="Claim form">
      <p className="text-sm text-slate-600">
        {isFound
          ? 'The finder has kept some identifying details private. Describe what only the owner would know so they can verify your claim.'
          : 'Tell the owner where and when you found it. Contact details are shared only if they accept.'}
      </p>
      <Field as="textarea" rows={3} label={isFound ? 'Why is this yours?' : 'Where did you find it?'} error={errors.message?.message} {...register('message')} />
      <Field as="textarea" rows={3} label="Identifying details" hint={isFound ? 'Marks, contents, serial numbers, lock-screen, etc.' : 'Anything that shows you have the item.'} error={errors.verificationDetails?.message} {...register('verificationDetails')} />
      {serverError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{serverError}</p>}
      <div className="flex gap-3">
        <button type="submit" className="btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Submitting…' : isFound ? 'Submit claim' : 'Send response'}</button>
        {onCancel && <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
