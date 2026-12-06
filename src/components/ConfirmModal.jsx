import { useEffect, useId, useRef } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';

/**
 * Accessible confirmation modal built on native <dialog> top-layer semantics.
 * Follows modern-web-guidance: no redundant role/aria-modal, native Esc & focus return,
 * safe action (Cancel) focused by default, and backdrop overscroll containment.
 */
export function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger', // 'danger' | 'primary'
  loading = false,
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Fallback light-dismiss for browsers lacking native closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return undefined;

    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const onDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e) => {
      if (pressedOutside && isOutside(e) && !loading) {
        onClose();
      }
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [loading, onClose]);

  const confirmBtnClass =
    tone === 'danger'
      ? 'bg-[#EF4444] hover:bg-[#DC2626] text-white shadow-[0_0_20px_rgba(239,68,68,0.3)]'
      : 'bg-[#3B82F6] hover:bg-[#2563EB] text-white shadow-[0_0_20px_rgba(59,130,246,0.3)]';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      closedby={loading ? 'none' : 'any'}
      onClose={() => {
        if (isOpen && !loading) onClose();
      }}
      onCancel={(e) => {
        if (loading) e.preventDefault();
      }}
      className="m-auto w-[calc(100vw-2rem)] max-w-md rounded-xl border border-[#2A3550] bg-[#111827] p-6 text-white shadow-2xl"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EF4444]/15 border border-[#EF4444]/40 text-[#EF4444]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h1 id={titleId} className="font-heading text-xl font-bold text-white">
            {title}
          </h1>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close confirmation dialog"
          className="rounded-lg p-1.5 text-[#CBD5E1] hover:bg-[#1A2235] hover:text-white transition-colors disabled:opacity-50"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <p className="mt-4 text-sm font-medium leading-relaxed text-[#CBD5E1]">
        {message}
      </p>

      <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
        <button
          type="button"
          autoFocus
          disabled={loading}
          onClick={onClose}
          className="rounded-lg border border-[#2A3550] bg-[#1A2235] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#232D45] transition-colors disabled:opacity-50"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={onConfirm}
          className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all disabled:opacity-60 ${confirmBtnClass}`}
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
