import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Field from './Field';
import ImageUploader from './ImageUploader';
import { itemSchema } from '../schemas';
import { CATEGORIES, LOCATIONS } from '../constants';
import { getErrorMessage, getFieldErrors } from '../services/api';
import { today } from '../utils/format';

/** Shared by the Lost form, the Found form and Edit. `onSubmit` receives FormData. */
export default function ItemForm({ type, initial, onSubmit, submitLabel }) {
  const isLost = type === 'lost';
  const [files, setFiles] = useState([]);
  const [existing, setExisting] = useState(initial?.images || []);
  const [removed, setRemoved] = useState([]);
  const [serverError, setServerError] = useState('');

  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      title: initial?.title || '', category: initial?.category || '', description: initial?.description || '',
      eventDate: initial?.eventDate ? initial.eventDate.slice(0, 10) : '', location: initial?.location || '',
      additionalDetails: initial?.additionalDetails || '', handoverLocation: initial?.handoverLocation || '',
      contactNote: initial?.contactNote || '',
    },
  });

  const submit = async (values) => {
    setServerError('');
    const fd = new FormData();
    if (!initial) fd.append('itemType', type);
    Object.entries(values).forEach(([k, v]) => { if (v !== undefined && !(k === 'handoverLocation' && isLost)) fd.append(k, v); });
    files.forEach((f) => fd.append('images', f));
    removed.forEach((u) => fd.append('removeImages', u));
    try { await onSubmit(fd); } catch (err) {
      Object.entries(getFieldErrors(err)).forEach(([f, message]) => setError(f, { message }));
      setServerError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="card space-y-5 p-5 sm:p-7" aria-label={`${isLost ? 'Lost' : 'Found'} item form`}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Item name" placeholder={isLost ? 'e.g. Blue Milton water bottle' : 'e.g. Black laptop bag'} error={errors.title?.message} {...register('title')} />
        <Field as="select" label="Category" error={errors.category?.message} {...register('category')}>
          <option value="">Choose a category</option>
          {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </Field>
      </div>
      <Field as="textarea" rows={4} label="Description" hint="Colour, brand, size, condition." error={errors.description?.message} {...register('description')} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field type="date" max={today()} label={isLost ? 'Date lost' : 'Date found'} error={errors.eventDate?.message} {...register('eventDate')} />
        <div>
          <Field label={isLost ? 'Where did you lose it?' : 'Where did you find it?'} list="campus-locations" placeholder="Pick or type a place" error={errors.location?.message} {...register('location')} />
          <datalist id="campus-locations">{LOCATIONS.map((l) => <option key={l} value={l} />)}</datalist>
        </div>
      </div>
      <Field as="textarea" rows={3} label={isLost ? 'Additional identifying details' : 'Private identifying details'}
        hint={isLost ? 'Marks, stickers, contents: anything that helps a finder confirm it is yours.' : 'Hidden from the public. Used to check that a claimant really owns the item.'}
        error={errors.additionalDetails?.message} {...register('additionalDetails')} />
      {!isLost && <Field label="Where is it kept now? (optional)" placeholder="e.g. Security desk, Admin Building" error={errors.handoverLocation?.message} {...register('handoverLocation')} />}
      <Field label="Contact or handover preference (optional)" hint="Only shown to the other person after you approve their claim. Your email is never public."
        placeholder="e.g. Message me after 5 pm, I can meet at the library" error={errors.contactNote?.message} {...register('contactNote')} />
      <ImageUploader files={files} onFilesChange={setFiles} existing={existing}
        onRemoveExisting={(url) => { setExisting((e) => e.filter((i) => i.url !== url)); setRemoved((r) => [...r, url]); }} />
      {serverError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{serverError}</p>}
      <div className="flex justify-end"><button type="submit" disabled={isSubmitting} className="btn-primary">{isSubmitting ? 'Saving…' : submitLabel}</button></div>
    </form>
  );
}
