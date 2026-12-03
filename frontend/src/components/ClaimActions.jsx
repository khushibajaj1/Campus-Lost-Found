import { useState } from 'react';
import ConfirmationDialog from './ConfirmationDialog';
import { claimsApi } from '../services';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

const COPY = {
  approved: { title: 'Approve this claim?', body: 'Other pending claims on this item will be closed and the claimant will see your contact details.', label: 'Approve claim', danger: false },
  rejected: { title: 'Reject this claim?', body: 'The claimant will be notified.', label: 'Reject claim', danger: true },
  completed: { title: 'Mark item as handed over?', body: 'This closes the listing as returned.', label: 'Mark as returned', danger: false },
};

export default function ClaimActions({ claim, onChanged }) {
  const [target, setTarget] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const buttons = {
    pending: [['approved', 'Approve', 'btn-primary'], ['rejected', 'Reject', 'btn-secondary']],
    approved: [['completed', 'Mark as returned', 'btn-primary'], ['rejected', 'Cancel claim', 'btn-secondary']],
  }[claim.claimStatus];
  if (!buttons) return null;

  const confirm = async () => {
    setBusy(true);
    try {
      await claimsApi.setStatus(claim.id, target, note || undefined);
      toast.success('Claim updated');
      setTarget(null); setNote('');
      onChanged?.();
    } catch (err) { toast.error(getErrorMessage(err)); setTarget(null); onChanged?.(); } finally { setBusy(false); }
  };

  const c = COPY[target] || {};
  return (
    <>
      {buttons.map(([status, label, cls]) => <button key={status} className={`${cls} btn-sm`} onClick={() => setTarget(status)}>{label}</button>)}
      <ConfirmationDialog open={Boolean(target)} title={c.title} message={c.body} confirmLabel={c.label} danger={c.danger} busy={busy} onConfirm={confirm} onCancel={() => setTarget(null)}>
        <label className="label mt-4" htmlFor="claim-note">Note (optional)</label>
        <textarea id="claim-note" rows={2} className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
      </ConfirmationDialog>
    </>
  );
}
