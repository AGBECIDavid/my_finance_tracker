import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

// Modale basée sur <dialog> natif : focus piégé, touche Échap, accessibilité gérées par le navigateur.
export default function Modal({ open, onClose, title, children, wide = false }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="modal-title"
      className={`modal w-full ${wide ? 'max-w-lg' : 'max-w-md'} rounded-t-2xl sm:rounded-xl p-0 shadow-2xl bg-surface text-ink border border-line`}
    >
      {open && (
        <div className="max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between px-6 py-4 border-b border-line sticky top-0 bg-surface z-10">
            <h2 id="modal-title" className="font-semibold text-lg">
              {title}
            </h2>
            <button onClick={onClose} className="icon-btn" aria-label="Fermer">
              <X size={20} />
            </button>
          </div>
          <div className="p-6 pb-safe">{children}</div>
        </div>
      )}
    </dialog>
  );
}
