import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon';
import { imageUrl } from '../services/api';

const MAX = 4;
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Controlled: `files` are new File objects, `existing` are already-saved images (edit mode). */
export default function ImageUploader({ files, onFilesChange, existing = [], onRemoveExisting }) {
  const input = useRef(null);
  const [error, setError] = useState('');
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);
  const count = files.length + existing.length;

  const add = (list) => {
    setError('');
    const picked = [...list];
    const bad = picked.find((f) => !TYPES.includes(f.type) || f.size > MAX_BYTES);
    if (bad) return setError(!TYPES.includes(bad.type) ? 'Only JPG, PNG or WebP images are allowed.' : 'Each image must be 5MB or smaller.');
    if (count + picked.length > MAX) return setError(`You can add up to ${MAX} images.`);
    onFilesChange([...files, ...picked]);
  };

  return (
    <div>
      <span className="label">Photos <span className="font-normal text-slate-400">(optional, up to {MAX})</span></span>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {existing.map((img) => (
          <Thumb key={img.url} src={imageUrl(img.url)} onRemove={() => onRemoveExisting(img.url)} />
        ))}
        {previews.map((src, i) => (
          <Thumb key={src} src={src} onRemove={() => onFilesChange(files.filter((_, j) => j !== i))} />
        ))}
        {count < MAX && (
          <button type="button" onClick={() => input.current.click()}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-300 text-xs font-medium text-slate-500 hover:border-brand-500 hover:text-brand-600">
            <Icon name="image" /> Add photo
          </button>
        )}
      </div>
      <input ref={input} type="file" accept={TYPES.join(',')} multiple hidden data-testid="image-input"
        onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
      {error && <p role="alert" className="mt-2 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}

function Thumb({ src, onRemove }) {
  return (
    <div className="relative aspect-square overflow-hidden rounded-xl border border-slate-200">
      <img src={src} alt="Selected item preview" className="h-full w-full object-cover" />
      <button type="button" onClick={onRemove} aria-label="Remove photo" className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/70 p-1 text-white hover:bg-slate-900"><Icon name="x" className="h-3.5 w-3.5" /></button>
    </div>
  );
}
