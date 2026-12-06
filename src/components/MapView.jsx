import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { MapPin } from 'lucide-react';

/**
 * Interactive Leaflet + OpenStreetMap view centered on the active emergency pole.
 * Uses a ResizeObserver so map tiles render reliably inside responsive panels and modals.
 */
export function MapView({
  lat,
  lng,
  poleId,
  poleName,
  address,
  heightClass = 'h-72 sm:h-80',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  const safeLat = Number.isFinite(Number(lat)) ? Number(lat) : 28.6139;
  const safeLng = Number.isFinite(Number(lng)) ? Number(lng) : 77.209;
  const initialCoordsRef = useRef([safeLat, safeLng]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return undefined;

    const map = L.map(container, {
      center: initialCoordsRef.current,
      zoom: 16,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    map.setView([safeLat, safeLng], 16, { animate: true });

    if (markerRef.current) {
      markerRef.current.remove();
    }

    const pulseIcon = L.divIcon({
      className: 'sentinel-marker-wrapper',
      html: `
        <div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
          <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(239,68,68,0.45);animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></span>
          <span style="position:relative;width:16px;height:16px;border-radius:9999px;background:#EF4444;border:3px solid #FFFFFF;box-shadow:0 0 14px rgba(239,68,68,0.9);"></span>
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    const marker = L.marker([safeLat, safeLng], { icon: pulseIcon }).addTo(map);
    marker.bindPopup(
      `<div style="font-family:Inter,sans-serif;min-width:170px;">
        <div style="font-weight:700;font-size:13px;color:#FFFFFF;">${poleName || 'Smart Pole'}</div>
        <div style="font-size:11px;color:#93C5FD;margin-top:2px;">${poleId || ''}</div>
        <div style="font-size:11px;color:#CBD5E1;margin-top:4px;">${address || ''}</div>
      </div>`
    );
    markerRef.current = marker;
  }, [safeLat, safeLng, poleId, poleName, address]);

  return (
    <div className="cmd-card p-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/40 text-[#93C5FD]">
            <MapPin className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-heading text-lg font-bold text-white leading-tight">
              Pole Tactical Location
            </h3>
            <p className="text-xs font-medium text-[#CBD5E1]">
              {address || `${safeLat.toFixed(5)}, ${safeLng.toFixed(5)}`}
            </p>
          </div>
        </div>
        <span className="rounded-lg border border-[#2A3550] bg-[#0A0F1C] px-3 py-1 text-xs font-semibold text-[#CBD5E1] tabular-nums">
          {safeLat.toFixed(5)}, {safeLng.toFixed(5)}
        </span>
      </div>

      <div
        ref={containerRef}
        className={`sentinel-leaflet-map w-full rounded-xl border border-[#2A3550] overflow-hidden z-0 ${heightClass}`}
        aria-label={`Map showing ${poleName || poleId || 'smart pole'} at ${safeLat}, ${safeLng}`}
      />
    </div>
  );
}
