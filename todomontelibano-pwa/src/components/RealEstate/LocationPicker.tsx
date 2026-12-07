import React, { useEffect, useId, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '../../styles/leaflet-fix.css';
import { Loader2, MapPin, Search, Shield } from 'lucide-react';
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_PRIVACY_RADIUS_M,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
  searchPlaces,
  type PlaceSuggestion,
} from '../../lib/osmLocation';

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

const pinIcon = L.divIcon({
  className: '',
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#e11d48;border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.35)"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const LocationPicker: React.FC<LocationPickerProps> = ({
  value,
  onChange,
  required = true,
}) => {
  const inputId = useId();
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [openSuggest, setOpenSuggest] = useState(false);
  const [searchError, setSearchError] = useState('');

  valueRef.current = value;
  onChangeRef.current = onChange;

  const syncOverlays = (
    center: L.LatLngExpression,
    approximate: boolean,
    radius: number,
  ) => {
    const map = mapRef.current;
    if (!map) return;

    if (approximate) {
      markerRef.current?.remove();
      markerRef.current = null;
      if (!circleRef.current) {
        circleRef.current = L.circle(center, {
          radius,
          color: '#e11d48',
          weight: 2,
          fillColor: '#fb7185',
          fillOpacity: 0.22,
        }).addTo(map);
      } else {
        circleRef.current.setLatLng(center);
        circleRef.current.setRadius(radius);
        if (!map.hasLayer(circleRef.current)) circleRef.current.addTo(map);
      }
      map.fitBounds(circleRef.current.getBounds(), { padding: [24, 24], maxZoom: 16 });
      return;
    }

    circleRef.current?.remove();
    circleRef.current = null;
    if (!markerRef.current) {
      markerRef.current = L.marker(center, { icon: pinIcon, draggable: true }).addTo(map);
      markerRef.current.on('dragend', () => {
        const pos = markerRef.current?.getLatLng();
        if (!pos) return;
        onChangeRef.current({
          ...valueRef.current,
          latitude: pos.lat,
          longitude: pos.lng,
        });
      });
    } else {
      markerRef.current.setLatLng(center);
      if (!map.hasLayer(markerRef.current)) markerRef.current.addTo(map);
    }
    map.setView(center, Math.max(map.getZoom(), 15));
  };

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;

    const initial =
      value.latitude != null && value.longitude != null
        ? { lat: value.latitude, lng: value.longitude }
        : DEFAULT_MAP_CENTER;

    const map = L.map(mapEl.current, {
      center: initial,
      zoom: 13,
      scrollWheelZoom: true,
    });
    L.tileLayer(OSM_TILE_URL, {
      attribution: OSM_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      const next = {
        ...valueRef.current,
        latitude: e.latlng.lat,
        longitude: e.latlng.lng,
        location:
          valueRef.current.location.trim() ||
          `${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}`,
      };
      onChangeRef.current(next);
      syncOverlays(
        e.latlng,
        next.is_approximate_location,
        next.privacy_radius_meters || DEFAULT_PRIVACY_RADIUS_M,
      );
    });

    mapRef.current = map;
    if (value.latitude != null && value.longitude != null) {
      syncOverlays(
        initial,
        value.is_approximate_location,
        value.privacy_radius_meters || DEFAULT_PRIVACY_RADIUS_M,
      );
    }

    const refresh = () => map.invalidateSize({ animate: false });
    const timers = [
      window.setTimeout(refresh, 0),
      window.setTimeout(refresh, 120),
      window.setTimeout(refresh, 400),
    ];
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => refresh())
        : null;
    if (mapEl.current && ro) ro.observe(mapEl.current);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      ro?.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;
    if (value.latitude == null || value.longitude == null) return;
    syncOverlays(
      { lat: value.latitude, lng: value.longitude },
      value.is_approximate_location,
      value.privacy_radius_meters || DEFAULT_PRIVACY_RADIUS_M,
    );
  }, [
    value.latitude,
    value.longitude,
    value.is_approximate_location,
    value.privacy_radius_meters,
  ]);

  useEffect(() => {
    const q = value.location.trim();
    if (q.length < 3) {
      setSuggestions([]);
      setSearching(false);
      setSearchError('');
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError('');
      try {
        const results = await searchPlaces(q, controller.signal);
        if (!controller.signal.aborted) {
          setSuggestions(results);
          setOpenSuggest(results.length > 0);
        }
      } catch {
        if (!controller.signal.aborted) {
          setSuggestions([]);
          setSearchError('No se pudo buscar lugares. Intenta de nuevo.');
        }
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 350);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [value.location]);

  const pickSuggestion = (place: PlaceSuggestion) => {
    const next = {
      ...value,
      location: place.label,
      latitude: place.lat,
      longitude: place.lng,
    };
    onChange(next);
    setOpenSuggest(false);
    setSuggestions([]);
    syncOverlays(
      { lat: place.lat, lng: place.lng },
      next.is_approximate_location,
      next.privacy_radius_meters || DEFAULT_PRIVACY_RADIUS_M,
    );
  };

  return (
    <div className="space-y-3">
      <label htmlFor={inputId} className="block text-sm font-medium mb-2">
        Ubicación *
      </label>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          id={inputId}
          required={required}
          className="input-field pl-10 pr-10"
          value={value.location}
          onChange={(e) => {
            onChange({ ...value, location: e.target.value });
            setOpenSuggest(true);
          }}
          onFocus={() => suggestions.length > 0 && setOpenSuggest(true)}
          onBlur={() => window.setTimeout(() => setOpenSuggest(false), 150)}
          placeholder="Busca el barrio, sector o zona (OpenStreetMap)"
          autoComplete="off"
        />
        {searching && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-rose-500" />
        )}
        {openSuggest && suggestions.length > 0 && (
          <ul className="absolute z-30 mt-1 w-full max-h-56 overflow-auto rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg">
            {suggestions.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className="w-full text-left px-3 py-2.5 text-sm hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-start gap-2"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pickSuggestion(s)}
                >
                  <MapPin className="w-4 h-4 mt-0.5 text-rose-500 shrink-0" />
                  <span>{s.label}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {searchError && <p className="text-xs text-amber-700 dark:text-amber-300">{searchError}</p>}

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

      <div className="w-full rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden bg-gray-100 dark:bg-gray-800">
        <div
          ref={mapEl}
          className="chever-map-shell w-full min-h-56 h-56 sm:min-h-64 sm:h-64 relative z-0"
          aria-label="Mapa de ubicación OpenStreetMap"
        />
      </div>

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
