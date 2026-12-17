import { useState } from 'react';
import Modal from './Modal.jsx';

export default function ConfirmDialog({ open, title, message, confirmLabel = 'Supprimer', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-slate-600">{message}</p>
      <div className="flex gap-2 pt-6">
        <button type="button" onClick={onClose} className="btn-secondary flex-1">
          Annuler
        </button>
        <button type="button" onClick={confirm} disabled={busy} className="btn-danger flex-1" autoFocus>
          {busy ? '…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
