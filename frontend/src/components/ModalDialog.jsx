import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * Accessible native modal <dialog> supporting declarative closedby="any"
 * plus click-outside fallback for browsers without closedBy support (Safari).
 */
export default function ModalDialog({ open, onClose, title, subtitle, children }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => onClose?.();
    dialog.addEventListener('close', handleClose);

    // Fallback light-dismiss for browsers without <dialog closedby> support
    const hasClosedBy = 'closedBy' in HTMLDialogElement.prototype;
    const handleBackdropClick = (event) => {
      if (hasClosedBy || event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    };
    dialog.addEventListener('click', handleBackdropClick);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('click', handleBackdropClick);
    };
  }, [onClose]);

  const titleId = title ? title.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'modal-title';

  return (
    <dialog
      ref={dialogRef}
      {...{ closedby: 'any' }}
      aria-labelledby={titleId}
      className="text-left"
    >
      <div className="bg-white rounded-[1.25rem] border border-[#E5DFD5] overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#EFEAE0] bg-[#FBF8F3]">
          <div>
            <h2 id={titleId} className="font-display text-xl font-semibold text-[#1F2421]">
              {title}
            </h2>
            {subtitle && (
              <p className="text-sm text-[#4E5952] mt-1">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close dialog"
            className="shrink-0 w-9 h-9 rounded-full inline-flex items-center justify-center text-[#4E5952] hover:bg-[#EAE3D7] hover:text-[#1F2421] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 max-h-[75vh] overflow-y-auto">{children}</div>
      </div>
    </dialog>
  );
}
