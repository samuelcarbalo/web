import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import { getMediaUrl } from '../../lib/api';

export interface ListingImageGalleryProps {
  title: string;
  image?: string | null;
  images?: string[] | null;
}

function resolveGallery(image?: string | null, images?: string[] | null): string[] {
  const fromList = (images || [])
    .map((url) => getMediaUrl(url) || url)
    .map((url) => url.trim())
    .filter(Boolean);
  const cover = (getMediaUrl(image || '') || image || '').trim();
  const merged = [...fromList];
  if (cover && !merged.includes(cover)) merged.unshift(cover);
  return Array.from(new Set(merged)).slice(0, 5);
}

const ListingImageGallery: React.FC<ListingImageGalleryProps> = ({ title, image, images }) => {
  const gallery = useMemo(() => resolveGallery(image, images), [image, images]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    setActive(0);
  }, [gallery.join('|')]);

  if (!gallery.length) {
    return (
      <div className="rounded-3xl overflow-hidden aspect-video bg-gray-100 dark:bg-gray-800 flex flex-col items-center justify-center text-gray-400 gap-2">
        <ImageOff className="w-8 h-8" />
        <span>Sin imagen</span>
      </div>
    );
  }

  const current = gallery[Math.min(active, gallery.length - 1)];
  const showNav = gallery.length > 1;

  const go = (delta: number) => {
    setActive((prev) => (prev + delta + gallery.length) % gallery.length);
  };

  return (
    <div className="space-y-3">
      <div className="relative rounded-3xl overflow-hidden aspect-video bg-gray-100 dark:bg-gray-800">
        <img
          src={current}
          alt={`${title} — foto ${active + 1}`}
          className="w-full h-full object-cover"
        />
        {showNav && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 text-white inline-flex items-center justify-center"
              aria-label="Foto anterior"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 text-white inline-flex items-center justify-center"
              aria-label="Foto siguiente"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <span className="absolute bottom-3 right-3 rounded-full bg-black/55 text-white text-xs font-medium px-2.5 py-1 tabular-nums">
              {active + 1} / {gallery.length}
            </span>
          </>
        )}
      </div>

      {showNav && (
        <div className="grid grid-cols-5 gap-2">
          {gallery.map((url, index) => (
            <button
              key={`${url}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              className={`relative aspect-video rounded-xl overflow-hidden border-2 transition-colors ${
                index === active
                  ? 'border-orange-500'
                  : 'border-transparent opacity-80 hover:opacity-100'
              }`}
              aria-label={`Ver foto ${index + 1}`}
              aria-current={index === active}
            >
              <img src={url} alt="" className="w-full h-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ListingImageGallery;
