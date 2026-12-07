import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Shield } from 'lucide-react';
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
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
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
  const lat = toNum(latitude);
  const lng = toNum(longitude);
  const radius = privacyRadiusMeters || DEFAULT_PRIVACY_RADIUS_M;
  const approximate = isApproximate !== false;
  const hasCoords = lat != null && lng != null;

  useEffect(() => {
    if (!hasCoords || !mapEl.current) return;

    const center = { lat: lat!, lng: lng! };
    const map = L.map(mapEl.current, {
      center,
      zoom: approximate ? 15 : 16,
      scrollWheelZoom: false,
    });
    L.tileLayer(OSM_TILE_URL, {
      attribution: OSM_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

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
    const resize = window.setTimeout(() => map.invalidateSize(), 80);

    return () => {
      window.clearTimeout(resize);
      map.remove();
      mapRef.current = null;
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

      {hasCoords ? (
        <div
          ref={mapEl}
          className="h-56 w-full rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 z-0"
          aria-label="Mapa de referencia OpenStreetMap"
        />
      ) : (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 px-3 py-3 text-sm text-amber-900 dark:text-amber-100">
          Usa la zona/barrio indicado arriba como referencia.
        </div>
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
