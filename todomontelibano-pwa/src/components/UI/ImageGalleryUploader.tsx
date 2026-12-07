import React, { memo, useId, useRef, useState } from 'react';
import { ImagePlus, Link2, Loader2, Star, Trash2, Upload, X } from 'lucide-react';
import { isValidHttpImageUrl } from '../../lib/imageUrl';
import {
  IMAGE_UPLOAD_ACCEPT,
  uploadImageToImgBB,
  validateImageFile,
} from '../../lib/imgbb';

export const PROPERTY_GALLERY_MAX = 5;

export interface ImageGalleryUploaderProps {
  id?: string;
  value: string[];
  onChange: (urls: string[]) => void;
  disabled?: boolean;
  max?: number;
}

type Tab = 'file' | 'url';

function normalizeUrls(urls: string[]): string[] {
  const cleaned: string[] = [];
  for (const raw of urls) {
    const url = raw.trim();
    if (url && !cleaned.includes(url)) cleaned.push(url);
  }
  return cleaned;
}

const ImageGalleryUploader: React.FC<ImageGalleryUploaderProps> = ({
  id,
  value,
  onChange,
  disabled = false,
  max = PROPERTY_GALLERY_MAX,
}) => {
  const autoId = useId();
  const inputId = id || autoId;
  const fileRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<Tab>('file');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const [urlDraft, setUrlDraft] = useState('');

  const photos = normalizeUrls(value).slice(0, max);
  const remaining = Math.max(0, max - photos.length);
  const atLimit = remaining === 0;

  const commit = (next: string[]) => {
    onChange(normalizeUrls(next).slice(0, max));
  };

  const addUrls = (incoming: string[]) => {
    const uniqueNew = incoming
      .map((u) => u.trim())
      .filter((u) => u && !photos.includes(u));
    if (!uniqueNew.length) return;

    if (uniqueNew.length > remaining) {
      setError(`Máximo ${max} fotos. Solo se agregaron ${remaining} de ${uniqueNew.length}.`);
      commit([...photos, ...uniqueNew.slice(0, remaining)]);
      return;
    }
    setError('');
    commit([...photos, ...uniqueNew]);
  };

  const removeAt = (index: number) => {
    setError('');
    commit(photos.filter((_, i) => i !== index));
  };

  const setAsCover = (index: number) => {
    if (index <= 0) return;
    const next = [...photos];
    const [picked] = next.splice(index, 1);
    next.unshift(picked);
    setError('');
    commit(next);
  };

  const onPickFiles = async (fileList: FileList | File[] | null) => {
    if (!fileList || disabled || atLimit) return;
    const files = Array.from(fileList);
    if (!files.length) return;

    if (files.length > remaining) {
      setError(`Máximo ${max} fotos. Se ignorarán ${files.length - remaining} archivo(s).`);
    } else {
      setError('');
    }

    const accepted = files.slice(0, remaining);
    const urls: string[] = [];
    setUploading(true);
    setProgress(5);

    try {
      for (let i = 0; i < accepted.length; i += 1) {
        const file = accepted[i];
        const formatError = validateImageFile(file);
        if (formatError) {
          setError(formatError);
          continue;
        }
        const url = await uploadImageToImgBB(file, (p) => {
          const base = (i / accepted.length) * 100;
          const slice = 100 / accepted.length;
          setProgress(Math.round(base + (p / 100) * slice));
        });
        urls.push(url);
      }
      if (urls.length) addUrls(urls);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo subir la imagen.');
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (atLimit || disabled) {
      setError(`Ya tienes ${max} fotos. Elimina una para agregar otra.`);
      return;
    }
    void onPickFiles(e.dataTransfer.files);
  };

  const commitUrlDraft = () => {
    const next = urlDraft.trim();
    if (!next) return;
    if (atLimit) {
      setError(`Ya tienes ${max} fotos. Elimina una para agregar otra.`);
      return;
    }
    if (!isValidHttpImageUrl(next)) {
      setError('Ingresa una URL válida (http o https).');
      return;
    }
    if (photos.includes(next)) {
      setError('Esa URL ya está en la galería.');
      return;
    }
    addUrls([next]);
    setUrlDraft('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          La primera foto es la portada del anuncio. Puedes reordenarla en cualquier momento.
        </p>
        <span
          className={`text-sm font-semibold tabular-nums ${
            atLimit ? 'text-orange-600' : 'text-gray-600 dark:text-gray-300'
          }`}
        >
          {photos.length} / {max} fotos
        </span>
      </div>

      {photos.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {photos.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className="relative aspect-square rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 group"
            >
              <img
                src={url}
                alt={`Foto ${index + 1}`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
              {index === 0 ? (
                <span className="absolute top-2 left-2 z-10 rounded-md bg-orange-600 text-white text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 shadow">
                  Portada / Principal
                </span>
              ) : null}
              {!disabled && (
                <div className="absolute inset-x-0 bottom-0 p-1.5 flex gap-1 bg-gradient-to-t from-black/70 to-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  {index > 0 && (
                    <button
                      type="button"
                      onClick={() => setAsCover(index)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-white/95 text-gray-800 text-[10px] font-semibold py-1.5 hover:bg-white"
                      title="Marcar como portada"
                    >
                      <Star className="w-3 h-3" />
                      Portada
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeAt(index)}
                    className="inline-flex items-center justify-center rounded-lg bg-red-500 hover:bg-red-600 text-white p-1.5"
                    aria-label={`Eliminar foto ${index + 1}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => removeAt(index)}
                disabled={disabled}
                className="absolute top-2 right-2 z-10 w-7 h-7 rounded-full bg-black/55 hover:bg-red-600 text-white inline-flex items-center justify-center disabled:opacity-40"
                aria-label="Quitar"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {!atLimit && (
        <div
          className={`rounded-3xl border border-gray-200 dark:border-gray-700 overflow-hidden ${
            disabled ? 'opacity-60 pointer-events-none' : ''
          }`}
        >
          <div className="grid grid-cols-2 bg-gray-50 dark:bg-gray-900/80 border-b border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={() => setTab('file')}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold uppercase tracking-wide ${
                tab === 'file'
                  ? 'bg-white dark:bg-gray-800 text-orange-700 dark:text-orange-300'
                  : 'text-gray-500 dark:text-gray-400'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              Subir archivo
            </button>
            <button
              type="button"
              onClick={() => setTab('url')}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold uppercase tracking-wide ${
                tab === 'url'
                  ? 'bg-white dark:bg-gray-800 text-orange-700 dark:text-orange-300'
                  : 'text-gray-500 dark:text-gray-400'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              Pegar URL
            </button>
          </div>

          <div className="p-3 bg-white dark:bg-gray-900">
            {tab === 'file' ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileRef.current?.click();
                }}
                onDragEnter={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                }}
                onDrop={onDrop}
                className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-colors ${
                  dragActive
                    ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                }`}
              >
                <input
                  ref={fileRef}
                  id={`${inputId}-file`}
                  type="file"
                  multiple
                  accept={IMAGE_UPLOAD_ACCEPT}
                  className="sr-only"
                  disabled={disabled || uploading}
                  onChange={(e) => void onPickFiles(e.target.files)}
                />
                <div className="w-11 h-11 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-2">
                  {uploading ? (
                    <Loader2 className="w-5 h-5 text-orange-600 animate-spin" />
                  ) : (
                    <ImagePlus className="w-5 h-5 text-gray-400" />
                  )}
                </div>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  {uploading
                    ? 'Subiendo imágenes…'
                    : dragActive
                      ? 'Suelta las imágenes aquí'
                      : `Arrastra o selecciona hasta ${remaining} foto${remaining === 1 ? '' : 's'}`}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  PNG, JPG, WEBP, GIF o SVG · máx. 2 MB c/u · {remaining} disponibles
                </p>
                {uploading && (
                  <div className="mt-3 h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                    <div
                      className="h-full bg-orange-600 transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="flex gap-2">
                  <input
                    id={`${inputId}-url`}
                    type="url"
                    value={urlDraft}
                    disabled={disabled || uploading}
                    onChange={(e) => {
                      setUrlDraft(e.target.value);
                      setError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitUrlDraft();
                      }
                    }}
                    className={`input-field flex-1 ${error ? 'border-red-500' : ''}`}
                    placeholder="https://ejemplo.com/foto.jpg"
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={commitUrlDraft}
                    disabled={disabled || uploading || !urlDraft.trim()}
                    className="btn-secondary px-4 disabled:opacity-50"
                  >
                    Agregar
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                  Pega un enlace HTTPS y pulsa Agregar o Enter. Cuenta dentro del máximo de {max}.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {atLimit && (
        <p className="text-sm text-orange-600 dark:text-orange-400">
          Galería completa ({max}/{max}). Elimina una foto para agregar otra.
        </p>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
};

export default memo(ImageGalleryUploader);
