import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '../../styles/leaflet-fix.css';
import { ExternalLink, Loader2, MapPin, Shield } from 'lucide-react';
import {
  DEFAULT_PRIVACY_RADIUS_M,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
} from '../../lib/osmLocation';

interface ListingLocationMapProps {
  location?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  isApproximate?: boolean | null;
  privacyRadiusMeters?: number | null;
  className?: string;
}

function toNum(value: number | string | null | undefined): number | null {
  if (value == null || value === '') return null;
  const n = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(n) || Number.isNaN(n)) return null;
  return n;
}

const pinIcon = L.divIcon({
  className: '',
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#e11d48;border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.35)"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const ListingLocationMap: React.FC<ListingLocationMapProps> = ({
  location,
  latitude,
  longitude,
  isApproximate = true,
  privacyRadiusMeters,
  className = '',
}) => {
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const lat = toNum(latitude);
  const lng = toNum(longitude);
  const radius = toNum(privacyRadiusMeters) || DEFAULT_PRIVACY_RADIUS_M;
  const approximate = isApproximate !== false;
  const hasCoords = lat != null && lng != null && !Number.isNaN(lat) && !Number.isNaN(lng);

  const mapsUrl = useMemo(() => {
    if (!hasCoords) return '';
    return `https://www.google.com/maps?q=${lat},${lng}`;
  }, [hasCoords, lat, lng]);

  useEffect(() => {
    if (!hasCoords) {
      setStatus('idle');
      return;
    }
    if (!mapEl.current) return;

    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    const timers: number[] = [];

    const mount = () => {
      if (cancelled || !mapEl.current) return;
      setStatus('loading');
      setErrorMsg('');

      try {
        // React StrictMode / remount: limpia id residual de Leaflet.
        const host = mapEl.current;
        if ((host as HTMLElement & { _leaflet_id?: number })._leaflet_id) {
          host.innerHTML = '';
          delete (host as HTMLElement & { _leaflet_id?: number })._leaflet_id;
        }

        const center: L.LatLngExpression = [lat!, lng!];
        const map = L.map(host, {
          center,
          zoom: approximate ? 15 : 16,
          scrollWheelZoom: false,
          attributionControl: true,
        });

        const tiles = L.tileLayer(OSM_TILE_URL, {
          attribution: OSM_ATTRIBUTION,
          maxZoom: 19,
          crossOrigin: true,
        });
        tiles.on('tileerror', () => {
          if (!cancelled) {
            setStatus('error');
            setErrorMsg('No se pudieron cargar las teselas del mapa.');
          }
        });
        tiles.addTo(map);

        if (approximate) {
          const circle = L.circle(center, {
            radius,
            color: '#e11d48',
            weight: 2,
            fillColor: '#fb7185',
            fillOpacity: 0.25,
          }).addTo(map);
          map.fitBounds(circle.getBounds(), { padding: [28, 28], maxZoom: 16 });
        } else {
          L.marker(center, { icon: pinIcon }).addTo(map);
        }

        mapRef.current = map;

        const refresh = () => {
          if (cancelled || !mapRef.current) return;
          mapRef.current.invalidateSize({ animate: false });
        };

        timers.push(window.setTimeout(refresh, 0));
        timers.push(window.setTimeout(refresh, 120));
        timers.push(window.setTimeout(refresh, 400));
        timers.push(
          window.setTimeout(() => {
            if (!cancelled) setStatus((s) => (s === 'error' ? s : 'ready'));
            refresh();
          }, 150),
        );

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => refresh());
          resizeObserver.observe(host);
        }

        window.addEventListener('orientationchange', refresh);
        return () => window.removeEventListener('orientationchange', refresh);
      } catch (err) {
        if (!cancelled) {
          setStatus('error');
          setErrorMsg(err instanceof Error ? err.message : 'Error al inicializar el mapa.');
        }
      }
    };

    const removeOrientation = mount();

    return () => {
      cancelled = true;
      removeOrientation?.();
      timers.forEach((t) => window.clearTimeout(t));
      resizeObserver?.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      if (mapEl.current) {
        mapEl.current.innerHTML = '';
        delete (mapEl.current as HTMLElement & { _leaflet_id?: number })._leaflet_id;
      }
    };
  }, [hasCoords, lat, lng, approximate, radius]);

  if (!location && !hasCoords) return null;

  return (
    <div className={`card-static space-y-3 ${className}`}>
      <h2 className="text-lg font-bold flex items-center gap-2">
        <MapPin className="w-5 h-5 text-rose-500" />
        Ubicación
      </h2>
      {location && (
        <p className="text-sm text-gray-600 dark:text-gray-300 font-medium">{location}</p>
      )}

      {hasCoords && (
        <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
          Zona de referencia: {lat!.toFixed(5)}, {lng!.toFixed(5)}
          {approximate ? ` · radio ~${radius} m` : ''}
        </p>
      )}

      {hasCoords ? (
        <div className="relative w-full rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800">
          <div
            ref={mapEl}
            className="chever-map-shell w-full min-h-64 h-64 sm:min-h-72 sm:h-72 relative z-0"
            aria-label="Mapa de referencia OpenStreetMap"
          />

          {status === 'loading' && (
            <div className="absolute inset-0 z-[500] flex items-center justify-center bg-gray-100/80 dark:bg-gray-900/70 pointer-events-none">
              <Loader2 className="w-6 h-6 animate-spin text-rose-600" />
            </div>
          )}

          {status === 'error' && (
            <div className="absolute inset-0 z-[500] flex flex-col items-center justify-center gap-3 bg-gray-100/95 dark:bg-gray-900/90 px-4 text-center">
              <p className="text-sm text-gray-700 dark:text-gray-200">
                {errorMsg || 'No se pudo mostrar el mapa aquí.'}
              </p>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-rose-600 hover:text-rose-700"
              >
                Abrir zona en Google Maps
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 px-3 py-3 text-sm text-amber-900 dark:text-amber-100">
          Usa la zona/barrio indicado arriba como referencia.
        </div>
      )}

      {hasCoords && status !== 'error' && (
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700"
        >
          Abrir zona en Google Maps
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      )}

      {approximate && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/80 dark:bg-emerald-950/20 px-3 py-3 text-sm text-emerald-900 dark:text-emerald-100">
          <Shield className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden />
          <p>
            Ubicación aproximada por seguridad del anunciante. Contacta al propietario para coordinar una
            visita y recibir la dirección exacta.
          </p>
        </div>
      )}
    </div>
  );
};

export default ListingLocationMap;
