import { useEffect, useId, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Download,
  Maximize2,
  X,
} from 'lucide-react';
import { SkeletonBox } from './Skeleton';

/**
 * Displays ESP32-CAM Cloudinary image capture with:
 *  - Skeleton loading state
 *  - Offline/broken image fallback
 *  - Download action
 *  - Native <dialog> click-to-zoom lightbox
 */
export function ImageViewer({
  imageUrl,
  alt = 'Smart Pole emergency camera capture',
  caption,
  fileName = 'emergency-capture.jpg',
  compact = false,
}) {
  const [loadedUrl, setLoadedUrl] = useState(null);
  const [errorUrl, setErrorUrl] = useState(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const dialogRef = useRef(null);
  const titleId = useId();

  const imgLoaded = Boolean(imageUrl) && loadedUrl === imageUrl;
  const imgError = Boolean(imageUrl) && errorUrl === imageUrl;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (lightboxOpen && !dialog.open) {
      dialog.showModal();
    } else if (!lightboxOpen && dialog.open) {
      dialog.close();
    }
  }, [lightboxOpen]);

  // Light-dismiss fallback when closedby="any" is unsupported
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
      if (pressedOutside && isOutside(e)) setLightboxOpen(false);
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleDownload = async () => {
    if (!imageUrl || imgError) return;
    setDownloading(true);
    try {
      if (imageUrl.startsWith('data:')) {
        const a = document.createElement('a');
        a.href = imageUrl;
        a.download = fileName.endsWith('.svg') ? fileName : `${fileName}.svg`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        const res = await fetch(imageUrl, { mode: 'cors' });
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(blobUrl);
      }
    } catch {
      window.open(imageUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="cmd-card p-6 flex flex-col gap-4 h-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/40 text-[#93C5FD]">
            <Camera className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-heading text-lg font-bold text-white leading-tight">
              ESP32-CAM Snapshot
            </h3>
            {caption && (
              <p className="text-xs font-medium text-[#CBD5E1]">{caption}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!imageUrl || imgError}
            onClick={() => setLightboxOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3550] bg-[#1A2235] px-3 py-2 text-xs font-semibold text-white hover:border-[#3B82F6] hover:bg-[#232D45] transition-colors disabled:opacity-40 cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            Zoom
          </button>
          <button
            type="button"
            disabled={!imageUrl || imgError || downloading}
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#3B82F6]/50 bg-[#3B82F6]/15 px-3 py-2 text-xs font-semibold text-[#93C5FD] hover:bg-[#3B82F6]/25 hover:text-white transition-colors disabled:opacity-40 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {downloading ? 'Saving...' : 'Download'}
          </button>
        </div>
      </div>

      {/* Main Image Frame */}
      <div
        className={`relative w-full overflow-hidden rounded-xl border border-[#2A3550] bg-[#05080F] ${
          compact ? 'aspect-[16/10]' : 'min-h-[280px] sm:min-h-[340px] flex-1'
        }`}
      >
        {!imgLoaded && !imgError && imageUrl && (
          <SkeletonBox className="absolute inset-0 h-full w-full rounded-none border-0" />
        )}

        {(!imageUrl || imgError) ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1A2235] border border-[#2A3550] text-[#CBD5E1]">
              <CameraOff className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="font-heading text-lg font-bold text-white">
              Capture Unavailable
            </p>
            <p className="max-w-xs text-xs font-medium text-[#CBD5E1]">
              The ESP32-CAM snapshot could not be loaded from Cloudinary. Check
              device upload status or network connectivity.
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Open full-size image lightbox"
            className="group relative block h-full w-full cursor-zoom-in focus-visible:outline-none"
          >
            <img
              src={imageUrl}
              alt={alt}
              onLoad={() => setLoadedUrl(imageUrl)}
              onError={() => {
                setErrorUrl(imageUrl);
                setLoadedUrl(imageUrl);
              }}
              className={`h-full w-full object-cover transition-all duration-300 group-hover:scale-[1.02] ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <span className="pointer-events-none absolute bottom-3 right-3 rounded-lg bg-[#05080F]/80 border border-[#2A3550] px-2.5 py-1 text-xs font-semibold text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
              Click to enlarge
            </span>
          </button>
        )}
      </div>

      {/* Native <dialog> Lightbox */}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        closedby="any"
        onClose={() => setLightboxOpen(false)}
        className="m-auto w-[calc(100vw-2rem)] max-w-5xl rounded-xl border border-[#2A3550] bg-[#0A0F1C] p-4 sm:p-6 text-white shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#2A3550]">
          <h1 id={titleId} className="font-heading text-xl font-bold text-white">
            {caption || 'Full Resolution Camera Capture'}
          </h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3B82F6]/50 bg-[#3B82F6]/15 px-3 py-2 text-xs font-semibold text-[#93C5FD] hover:bg-[#3B82F6]/25 hover:text-white transition-colors"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download
            </button>
            <button
              type="button"
              autoFocus
              onClick={() => setLightboxOpen(false)}
              aria-label="Close lightbox"
              className="rounded-lg border border-[#2A3550] bg-[#1A2235] p-2 text-[#CBD5E1] hover:text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-center overflow-hidden rounded-lg bg-[#05080F]">
          {imageUrl && !imgError && (
            <img
              src={imageUrl}
              alt={alt}
              className="max-h-[75vh] w-auto object-contain"
            />
          )}
        </div>
      </dialog>
    </div>
  );
}
