import { useState } from 'react';
import ConfirmationDialog from './ConfirmationDialog';
import { REPORT_REASONS } from '../constants';
import { reportsApi } from '../services';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function ReportDialog({ open, itemId, onClose }) {
  const [reason, setReason] = useState('spam');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const submit = async () => {
    setBusy(true);
    try {
      await reportsApi.create({ reportedItem: itemId, reason, description });
      toast.success('Report sent. A moderator will review it.');
      onClose();
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <ConfirmationDialog open={open} title="Report this listing" confirmLabel="Send report" busy={busy} onConfirm={submit} onCancel={onClose}>
      <div className="mt-4 space-y-3">
        <div>
          <label className="label" htmlFor="rep-reason">Reason</label>
          <select id="rep-reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
            {REPORT_REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="rep-desc">Details (optional)</label>
          <textarea id="rep-desc" rows={3} className="input" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} />
        </div>
      </div>
    </ConfirmationDialog>
  );
}
