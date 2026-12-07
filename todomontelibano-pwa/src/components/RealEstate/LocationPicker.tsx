import React, { useEffect, useId, useRef, useState } from 'react';
import { MapPin, Shield } from 'lucide-react';
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_PRIVACY_RADIUS_M,
  hasGoogleMapsApiKey,
  loadGoogleMaps,
  type GoogleAutocomplete,
  type GoogleCircle,
  type GoogleMap,
  type GoogleMarker,
  type LatLng,
} from '../../lib/googleMaps';

export type LocationPickerValue = {
  location: string;
  latitude: number | null;
  longitude: number | null;
  is_approximate_location: boolean;
  privacy_radius_meters: number;
};

interface LocationPickerProps {
  value: LocationPickerValue;
  onChange: (next: LocationPickerValue) => void;
  required?: boolean;
}

const LocationPicker: React.FC<LocationPickerProps> = ({
  value,
  onChange,
  required = true,
}) => {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapObj = useRef<GoogleMap | null>(null);
  const markerObj = useRef<GoogleMarker | null>(null);
  const circleObj = useRef<GoogleCircle | null>(null);
  const autocompleteObj = useRef<GoogleAutocomplete | null>(null);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const [mapsReady, setMapsReady] = useState(false);
  const [mapsError, setMapsError] = useState('');
  const mapsAvailable = hasGoogleMapsApiKey();

  valueRef.current = value;
  onChangeRef.current = onChange;

  const applyMapVisuals = (
    g: Awaited<ReturnType<typeof loadGoogleMaps>>,
    center: LatLng,
    approximate: boolean,
    radius: number,
  ) => {
    if (!mapObj.current) return;
    mapObj.current.setCenter(center);
    mapObj.current.setZoom(approximate ? 15 : 16);

    if (approximate) {
      markerObj.current?.setMap(null);
      if (!circleObj.current) {
        circleObj.current = new g.maps.Circle({
          map: mapObj.current,
          center,
          radius,
          strokeColor: '#e11d48',
          strokeOpacity: 0.85,
          strokeWeight: 2,
          fillColor: '#fb7185',
          fillOpacity: 0.22,
        });
      } else {
        circleObj.current.setMap(mapObj.current);
        circleObj.current.setCenter(center);
        circleObj.current.setRadius(radius);
      }
      const bounds = circleObj.current.getBounds();
      if (bounds) mapObj.current.fitBounds(bounds);
      return;
    }

    circleObj.current?.setMap(null);
    if (!markerObj.current) {
      markerObj.current = new g.maps.Marker({
        map: mapObj.current,
        position: center,
        draggable: true,
      });
      g.maps.event.addListener(markerObj.current, 'dragend', () => {
        const pos = markerObj.current?.getPosition();
        if (!pos) return;
        onChangeRef.current({
          ...valueRef.current,
          latitude: pos.lat(),
          longitude: pos.lng(),
        });
      });
    } else {
      markerObj.current.setMap(mapObj.current);
      markerObj.current.setPosition(center);
    }
  };

  useEffect(() => {
    if (!mapsAvailable) return;
    let cancelled = false;

    loadGoogleMaps()
      .then((g) => {
        if (cancelled || !mapRef.current || !inputRef.current) return;
        const current = valueRef.current;
        const initial: LatLng =
          current.latitude != null && current.longitude != null
            ? { lat: current.latitude, lng: current.longitude }
            : DEFAULT_MAP_CENTER;

        mapObj.current = new g.maps.Map(mapRef.current, {
          center: initial,
          zoom: 14,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });

        autocompleteObj.current = new g.maps.places.Autocomplete(inputRef.current, {
          fields: ['formatted_address', 'geometry', 'name'],
          componentRestrictions: { country: ['co'] },
        });

        autocompleteObj.current.addListener('place_changed', () => {
          const place = autocompleteObj.current?.getPlace();
          const loc = place?.geometry?.location;
          if (!loc) return;
          const nextCenter = { lat: loc.lat(), lng: loc.lng() };
          const label =
            place.formatted_address ||
            place.name ||
            inputRef.current?.value ||
            valueRef.current.location;
          const next = {
            ...valueRef.current,
            location: label,
            latitude: nextCenter.lat,
            longitude: nextCenter.lng,
          };
          onChangeRef.current(next);
          applyMapVisuals(
            g,
            nextCenter,
            next.is_approximate_location,
            next.privacy_radius_meters || DEFAULT_PRIVACY_RADIUS_M,
          );
        });

        g.maps.event.addListener(mapObj.current, 'click', (...args: unknown[]) => {
          const evt = args[0] as { latLng?: { lat: () => number; lng: () => number } };
          const clicked = evt?.latLng;
          if (!clicked) return;
          const nextCenter = { lat: clicked.lat(), lng: clicked.lng() };
          const next = {
            ...valueRef.current,
            latitude: nextCenter.lat,
            longitude: nextCenter.lng,
            location:
              valueRef.current.location.trim() ||
              `${nextCenter.lat.toFixed(5)}, ${nextCenter.lng.toFixed(5)}`,
          };
          onChangeRef.current(next);
          applyMapVisuals(
            g,
            nextCenter,
            next.is_approximate_location,
            next.privacy_radius_meters || DEFAULT_PRIVACY_RADIUS_M,
          );
        });

        if (current.latitude != null && current.longitude != null) {
          applyMapVisuals(
            g,
            initial,
            current.is_approximate_location,
            current.privacy_radius_meters || DEFAULT_PRIVACY_RADIUS_M,
          );
        }

        setMapsReady(true);
        setMapsError('');
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setMapsError(err.message || 'No se pudo cargar Google Maps.');
          setMapsReady(false);
        }
      });

    return () => {
      cancelled = true;
      if (window.google?.maps && mapObj.current) {
        window.google.maps.event.clearInstanceListeners(mapObj.current);
      }
      markerObj.current?.setMap(null);
      circleObj.current?.setMap(null);
      mapObj.current = null;
      markerObj.current = null;
      circleObj.current = null;
      autocompleteObj.current = null;
    };
  }, [mapsAvailable]);

  useEffect(() => {
    if (!mapsReady || !window.google?.maps) return;
    if (value.latitude == null || value.longitude == null) return;
    applyMapVisuals(
      window.google,
      { lat: value.latitude, lng: value.longitude },
      value.is_approximate_location,
      value.privacy_radius_meters || DEFAULT_PRIVACY_RADIUS_M,
    );
  }, [
    mapsReady,
    value.latitude,
    value.longitude,
    value.is_approximate_location,
    value.privacy_radius_meters,
  ]);

  return (
    <div className="space-y-3">
      <label htmlFor={inputId} className="block text-sm font-medium mb-2">
        Ubicación *
      </label>
      <div className="relative">
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          id={inputId}
          ref={inputRef}
          required={required}
          className="input-field pl-10"
          value={value.location}
          onChange={(e) => onChange({ ...value, location: e.target.value })}
          placeholder="Busca el barrio, sector o zona en Google Maps"
          autoComplete="off"
        />
      </div>

      <label className="flex items-start gap-3 rounded-2xl border border-rose-100 dark:border-rose-900/40 bg-rose-50/60 dark:bg-rose-950/20 px-3 py-2.5 cursor-pointer">
        <input
          type="checkbox"
          className="mt-1"
          checked={value.is_approximate_location}
          onChange={(e) =>
            onChange({
              ...value,
              is_approximate_location: e.target.checked,
              privacy_radius_meters:
                value.privacy_radius_meters || DEFAULT_PRIVACY_RADIUS_M,
            })
          }
        />
        <span className="text-sm text-gray-700 dark:text-gray-200">
          <strong className="font-semibold">Ubicación aproximada (recomendado)</strong>
          <span className="block text-xs text-gray-500 mt-0.5">
            Se mostrará una zona de referencia (~
            {value.privacy_radius_meters || DEFAULT_PRIVACY_RADIUS_M} m), no la puerta exacta.
          </span>
        </span>
      </label>

      {value.is_approximate_location && (
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">
            Radio de privacidad: {value.privacy_radius_meters || DEFAULT_PRIVACY_RADIUS_M} m
          </label>
          <input
            type="range"
            min={300}
            max={500}
            step={50}
            value={value.privacy_radius_meters || DEFAULT_PRIVACY_RADIUS_M}
            onChange={(e) =>
              onChange({
                ...value,
                privacy_radius_meters: Number(e.target.value),
              })
            }
            className="w-full accent-rose-600"
          />
        </div>
      )}

      {!mapsAvailable || mapsError ? (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-3 py-3 text-sm text-amber-900 dark:text-amber-100">
          {mapsError ||
            'Google Maps no está configurado (VITE_GOOGLE_MAPS_API_KEY). Puedes escribir barrio/sector manualmente; el mapa se habilitará cuando exista la clave.'}
        </div>
      ) : (
        <div
          ref={mapRef}
          className="h-56 w-full rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden bg-gray-100 dark:bg-gray-800"
          aria-label="Mapa de ubicación"
        />
      )}

      <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 px-3 py-3 text-sm text-slate-700 dark:text-slate-200">
        <Shield className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden />
        <p>
          Por tu seguridad, puedes seleccionar una ubicación aproximada (barrio o sector) en lugar de la
          dirección exacta. En la publicación se mostrará una zona de referencia.
        </p>
      </div>
    </div>
  );
};

export default LocationPicker;
