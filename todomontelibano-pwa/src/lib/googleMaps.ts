/** Carga perezosa de Google Maps JS (Places + Maps). */

export const DEFAULT_MAP_CENTER = { lat: 7.9794, lng: -75.4202 }; // Montelíbano, Córdoba
export const DEFAULT_PRIVACY_RADIUS_M = 400;

export type LatLng = { lat: number; lng: number };

export type GoogleMapsApi = {
  maps: {
    Map: new (el: HTMLElement, opts?: Record<string, unknown>) => GoogleMap;
    Marker: new (opts?: Record<string, unknown>) => GoogleMarker;
    Circle: new (opts?: Record<string, unknown>) => GoogleCircle;
    LatLng: new (lat: number, lng: number) => { lat: () => number; lng: () => number };
    places: {
      Autocomplete: new (
        input: HTMLInputElement,
        opts?: Record<string, unknown>,
      ) => GoogleAutocomplete;
    }
    event: {
      addListener: (instance: unknown, name: string, handler: (...args: unknown[]) => void) => unknown;
      clearInstanceListeners: (instance: unknown) => void;
    };
  };
};

export type GoogleMap = {
  setCenter: (c: LatLng) => void;
  setZoom: (z: number) => void;
  panTo: (c: LatLng) => void;
  fitBounds: (b: unknown) => void;
};

export type GoogleMarker = {
  setMap: (map: GoogleMap | null) => void;
  setPosition: (c: LatLng) => void;
  getPosition: () => { lat: () => number; lng: () => number } | null;
};

export type GoogleCircle = {
  setMap: (map: GoogleMap | null) => void;
  setCenter: (c: LatLng) => void;
  setRadius: (r: number) => void;
  getBounds: () => unknown;
};

export type GoogleAutocomplete = {
  getPlace: () => {
    formatted_address?: string;
    name?: string;
    geometry?: { location?: { lat: () => number; lng: () => number } };
  };
  addListener: (name: string, handler: () => void) => unknown;
};

declare global {
  interface Window {
    google?: GoogleMapsApi;
  }
}

export function getGoogleMapsApiKey(): string {
  return String(import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
}

export function hasGoogleMapsApiKey(): boolean {
  return getGoogleMapsApiKey().length > 0;
}

let loadPromise: Promise<GoogleMapsApi> | null = null;

export function loadGoogleMaps(): Promise<GoogleMapsApi> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Maps solo está disponible en el navegador.'));
  }
  if (window.google?.maps) {
    return Promise.resolve(window.google);
  }
  if (loadPromise) return loadPromise;

  const apiKey = getGoogleMapsApiKey();
  if (!apiKey) {
    return Promise.reject(new Error('Falta VITE_GOOGLE_MAPS_API_KEY.'));
  }

  loadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-chever-google-maps]');
    if (existing) {
      existing.addEventListener('load', () => {
        if (window.google?.maps) resolve(window.google);
        else reject(new Error('Google Maps no inicializó.'));
      });
      existing.addEventListener('error', () => reject(new Error('No se pudo cargar Google Maps.')));
      return;
    }

    const script = document.createElement('script');
    script.dataset.cheverGoogleMaps = '1';
    script.async = true;
    script.defer = true;
    script.src =
      `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}` +
      '&libraries=places&language=es&region=CO';
    script.onload = () => {
      if (window.google?.maps) resolve(window.google);
      else reject(new Error('Google Maps no inicializó.'));
    };
    script.onerror = () => {
      loadPromise = null;
      reject(new Error('No se pudo cargar Google Maps.'));
    };
    document.head.appendChild(script);
  });

  return loadPromise;
}
