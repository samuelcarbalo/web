import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Shield } from 'lucide-react';
import {
  DEFAULT_PRIVACY_RADIUS_M,
  hasGoogleMapsApiKey,
  loadGoogleMaps,
  type GoogleCircle,
  type GoogleMap,
  type GoogleMarker,
} from '../../lib/googleMaps';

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

const ListingLocationMap: React.FC<ListingLocationMapProps> = ({
  location,
  latitude,
  longitude,
  isApproximate = true,
  privacyRadiusMeters,
  className = '',
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapObj = useRef<GoogleMap | null>(null);
  const markerObj = useRef<GoogleMarker | null>(null);
  const circleObj = useRef<GoogleCircle | null>(null);
  const [error, setError] = useState('');
  const lat = toNum(latitude);
  const lng = toNum(longitude);
  const radius = privacyRadiusMeters || DEFAULT_PRIVACY_RADIUS_M;
  const approximate = isApproximate !== false;
  const hasCoords = lat != null && lng != null;
  const mapsAvailable = hasGoogleMapsApiKey();

  useEffect(() => {
    if (!mapsAvailable || !hasCoords || !mapRef.current) return;
    let cancelled = false;

    loadGoogleMaps()
      .then((g) => {
        if (cancelled || !mapRef.current) return;
        const center = { lat: lat!, lng: lng! };
        mapObj.current = new g.maps.Map(mapRef.current, {
          center,
          zoom: approximate ? 15 : 16,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          gestureHandling: 'cooperative',
        });

        if (approximate) {
          circleObj.current = new g.maps.Circle({
            map: mapObj.current,
            center,
            radius,
            strokeColor: '#e11d48',
            strokeOpacity: 0.9,
            strokeWeight: 2,
            fillColor: '#fb7185',
            fillOpacity: 0.25,
          });
          const bounds = circleObj.current.getBounds();
          if (bounds) mapObj.current.fitBounds(bounds);
        } else {
          markerObj.current = new g.maps.Marker({
            map: mapObj.current,
            position: center,
          });
        }
        setError('');
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message || 'No se pudo cargar el mapa.');
      });

    return () => {
      cancelled = true;
      markerObj.current?.setMap(null);
      circleObj.current?.setMap(null);
      mapObj.current = null;
      markerObj.current = null;
      circleObj.current = null;
    };
  }, [mapsAvailable, hasCoords, lat, lng, approximate, radius]);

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

      {hasCoords && mapsAvailable && !error ? (
        <div
          ref={mapRef}
          className="h-56 w-full rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800"
          aria-label="Mapa de referencia de la propiedad"
        />
      ) : hasCoords && (error || !mapsAvailable) ? (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 px-3 py-3 text-sm text-amber-900 dark:text-amber-100">
          {error || 'Mapa no disponible. Usa la zona/barrio indicado arriba como referencia.'}
        </div>
      ) : null}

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
