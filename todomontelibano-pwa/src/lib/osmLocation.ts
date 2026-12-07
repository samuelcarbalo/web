/** Leaflet + OpenStreetMap helpers y geocodificación gratuita (Photon / Nominatim). */

export const DEFAULT_MAP_CENTER = { lat: 7.9794, lng: -75.4202 }; // Montelíbano, Córdoba
export const DEFAULT_PRIVACY_RADIUS_M = 400;

export type LatLng = { lat: number; lng: number };

export type PlaceSuggestion = {
  id: string;
  label: string;
  lat: number;
  lng: number;
};

const PHOTON_URL = 'https://photon.komoot.io/api/';
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

function buildPhotonLabel(props: Record<string, unknown>): string {
  const parts = [
    props.name,
    props.street,
    props.district || props.suburb || props.neighbourhood,
    props.city || props.town || props.village || props.county,
    props.state,
    props.country,
  ]
    .map((p) => String(p || '').trim())
    .filter(Boolean);
  return [...new Set(parts)].join(', ');
}

async function searchPhoton(query: string, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  const url = new URL(PHOTON_URL);
  url.searchParams.set('q', query);
  url.searchParams.set('limit', '6');
  url.searchParams.set('lang', 'es');
  url.searchParams.set('lat', String(DEFAULT_MAP_CENTER.lat));
  url.searchParams.set('lon', String(DEFAULT_MAP_CENTER.lng));

  const res = await fetch(url.toString(), { signal });
  if (!res.ok) throw new Error(`Photon ${res.status}`);
  const data = (await res.json()) as {
    features?: Array<{
      geometry?: { coordinates?: [number, number] };
      properties?: Record<string, unknown>;
    }>;
  };

  return (data.features || [])
    .map((f, i) => {
      const coords = f.geometry?.coordinates;
      const props = f.properties || {};
      if (!coords || coords.length < 2) return null;
      const [lng, lat] = coords;
      const label = buildPhotonLabel(props);
      if (!label) return null;
      return {
        id: `photon-${i}-${lat}-${lng}`,
        label,
        lat,
        lng,
      } satisfies PlaceSuggestion;
    })
    .filter((x): x is PlaceSuggestion => !!x);
}

async function searchNominatim(query: string, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  const url = new URL(NOMINATIM_URL);
  url.searchParams.set('q', query);
  url.searchParams.set('format', 'json');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('limit', '6');
  url.searchParams.set('countrycodes', 'co');
  url.searchParams.set('accept-language', 'es');

  const res = await fetch(url.toString(), {
    signal,
    headers: {
      Accept: 'application/json',
    },
  });
  if (!res.ok) throw new Error(`Nominatim ${res.status}`);
  const data = (await res.json()) as Array<{
    place_id?: number | string;
    display_name?: string;
    lat?: string;
    lon?: string;
  }>;

  return (data || [])
    .map((row, i) => {
      const lat = Number(row.lat);
      const lng = Number(row.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || !row.display_name) return null;
      return {
        id: `nominatim-${row.place_id ?? i}`,
        label: row.display_name,
        lat,
        lng,
      } satisfies PlaceSuggestion;
    })
    .filter((x): x is PlaceSuggestion => !!x);
}

/** Busca barrios/ciudades: Photon primero, Nominatim como respaldo. */
export async function searchPlaces(
  query: string,
  signal?: AbortSignal,
): Promise<PlaceSuggestion[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  try {
    const photon = await searchPhoton(q, signal);
    if (photon.length > 0) return photon;
  } catch {
    /* fallback */
  }

  try {
    return await searchNominatim(q, signal);
  } catch {
    return [];
  }
}

export const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
