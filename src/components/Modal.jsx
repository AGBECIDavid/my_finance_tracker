import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

// Modale basée sur <dialog> natif : focus piégé, touche Échap, accessibilité gérées par le navigateur.
export default function Modal({ open, onClose, title, children }) {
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
      className="modal w-full max-w-md rounded-t-2xl sm:rounded-xl p-0 shadow-xl backdrop:bg-black/50 mb-0 sm:mb-auto"
    >
      {open && (
        <div className="max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white">
            <h2 id="modal-title" className="font-semibold text-lg">
              {title}
            </h2>
            <button onClick={onClose} className="icon-btn" aria-label="Fermer">
              <X size={20} />
            </button>
          </div>
          <div className="p-6">{children}</div>
        </div>
      )}
    </dialog>
  );
}
