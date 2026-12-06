import { useEffect, useId, useRef } from 'react';
import { Calendar, MapPin, Radio, Trash2, X } from 'lucide-react';
import { formatDateTime } from '../utils/formatDate';
import { ImageViewer } from './ImageViewer';
import { MapView } from './MapView';

/**
 * Full-detail inspection modal for past emergencies in /history.
 * Built on native <dialog> top-layer modal semantics.
 */
export function HistoryDetailModal({
  emergency,
  onClose,
  onDeleteRequest,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const isOpen = Boolean(emergency);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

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
      if (pressedOutside && isOutside(e)) onClose();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      closedby="any"
      onClose={() => {
        if (isOpen) onClose();
      }}
      className="m-auto w-[calc(100vw-2rem)] max-w-5xl rounded-xl border border-[#2A3550] bg-[#0A0F1C] p-6 text-white shadow-2xl"
    >
      {emergency && (
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#2A3550] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#93C5FD]">
                  Incident Record • {emergency.id}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider border ${
                    emergency.status === 'active'
                      ? 'bg-[#EF4444]/20 border-[#EF4444]/60 text-[#FCA5A5]'
                      : 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#86EFAC]'
                  }`}
                >
                  {emergency.status}
                </span>
              </div>
              <h1 id={titleId} className="mt-1 font-heading text-2xl font-bold text-white">
                {emergency.poleName}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              {onDeleteRequest && (
                <button
                  type="button"
                  onClick={() => onDeleteRequest(emergency)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/50 bg-[#EF4444]/15 px-3 py-2 text-xs font-semibold text-[#FCA5A5] hover:bg-[#EF4444]/25 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete Record
                </button>
              )}
              <button
                type="button"
                autoFocus
                onClick={onClose}
                aria-label="Close detail modal"
                className="rounded-lg border border-[#2A3550] bg-[#1A2235] p-2 text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Metadata Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-lg border border-[#2A3550] bg-[#111827] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                <Radio className="h-4 w-4 text-[#3B82F6]" aria-hidden="true" />
                Pole Identifier
              </div>
              <p className="mt-1 font-heading text-lg font-bold text-white">
                {emergency.poleId}
              </p>
            </div>

            <div className="rounded-lg border border-[#2A3550] bg-[#111827] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                <Calendar className="h-4 w-4 text-[#3B82F6]" aria-hidden="true" />
                Timestamp
              </div>
              <p className="mt-1 text-sm font-semibold text-white">
                {formatDateTime(emergency.createdAt)}
              </p>
            </div>

            <div className="rounded-lg border border-[#2A3550] bg-[#111827] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
                <MapPin className="h-4 w-4 text-[#3B82F6]" aria-hidden="true" />
                Address
              </div>
              <p className="mt-1 text-sm font-medium text-white">
                {emergency.location?.address || 'N/A'}
              </p>
            </div>
          </div>

          {/* Image + Map */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ImageViewer
              imageUrl={emergency.imageUrl}
              caption={`${emergency.poleId} • ${formatDateTime(emergency.createdAt)}`}
              fileName={`${emergency.poleId}-${emergency.id}.jpg`}
              compact
            />
            <MapView
              lat={emergency.location?.lat}
              lng={emergency.location?.lng}
              poleId={emergency.poleId}
              poleName={emergency.poleName}
              address={emergency.location?.address}
              heightClass="h-64 sm:h-72"
            />
          </div>
        </div>
      )}
    </dialog>
  );
}
