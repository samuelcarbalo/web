import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, House, DollarSign, FileText, ImagePlus } from 'lucide-react';
import { useListing, useUpdateListing } from '../../hooks/useRealEstate';
import { usePermissions } from '../../hooks/usePermissions';
import { getMediaUrl } from '../../lib/api';
import { DEFAULT_PRIVACY_RADIUS_M } from '../../lib/osmLocation';
import { digitsOnly, parseCurrencyInput } from '../../lib/currencyFormat';
import ImageGalleryUploader from '../../components/UI/ImageGalleryUploader';
import CurrencyInput from '../../components/UI/CurrencyInput';
import LocationPicker, {
  type LocationPickerValue,
} from '../../components/RealEstate/LocationPicker';

function toCoord(value: number | string | null | undefined): number | null {
  if (value == null || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

const EditListing: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const listingId = id || '';
  const { isOwner: checkIsOwner } = usePermissions();
  const { data: listing, isLoading } = useListing(listingId);
  const updateListing = useUpdateListing();

  const [form, setForm] = useState({
    title: '',
    description: '',
    price: '',
    currency: 'COP',
    category: 'sale' as 'sale' | 'rent',
    property_type: 'apartment' as 'house' | 'apartment' | 'studio' | 'lot' | 'commercial' | 'farm',
    contact_name: '',
    contact_phone: '',
    contact_email: '',
  });
  const [locationValue, setLocationValue] = useState<LocationPickerValue>({
    location: '',
    latitude: null,
    longitude: null,
    is_approximate_location: true,
    privacy_radius_meters: DEFAULT_PRIVACY_RADIUS_M,
  });
  const [images, setImages] = useState<string[]>([]);

  useEffect(() => {
    if (listing) {
      if (!checkIsOwner(listing)) {
        navigate(`/bienes-raices/${listingId}`);
        return;
      }
      setForm({
        title: listing.title,
        description: listing.description,
        price: digitsOnly(String(Math.trunc(Number(listing.price)))),
        currency: listing.currency,
        category: listing.category,
        property_type: listing.property_type,
        contact_name: listing.contact_name || '',
        contact_phone: listing.contact_phone || '',
        contact_email: listing.contact_email || '',
      });
      setLocationValue({
        location: listing.location || '',
        latitude: toCoord(listing.latitude),
        longitude: toCoord(listing.longitude),
        is_approximate_location: listing.is_approximate_location !== false,
        privacy_radius_meters: listing.privacy_radius_meters || DEFAULT_PRIVACY_RADIUS_M,
      });
      const fromApi = (listing.images || [])
        .map((url) => getMediaUrl(url) || url)
        .map((url) => url.trim())
        .filter(Boolean);
      const cover = (getMediaUrl(listing.image) || listing.image || '').trim();
      const gallery = fromApi.length
        ? fromApi
        : cover
          ? [cover]
          : [];
      setImages(Array.from(new Set(gallery)).slice(0, 5));
    }
  }, [listing, checkIsOwner, listingId, navigate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!locationValue.location.trim()) return;
    const price = parseCurrencyInput(form.price);
    if (price <= 0) return;
    const gallery = images.map((url) => url.trim()).filter(Boolean).slice(0, 5);
    updateListing.mutate(
      {
        id: listingId,
        data: {
          ...form,
          price,
          images: gallery,
          image: gallery[0] || '',
          location: locationValue.location.trim(),
          latitude: locationValue.latitude,
          longitude: locationValue.longitude,
          is_approximate_location: locationValue.is_approximate_location,
          privacy_radius_meters: locationValue.privacy_radius_meters,
        },
      },
      { onSuccess: () => navigate(`/bienes-raices/${listingId}`) },
    );
  };

  if (isLoading || !listing) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-rose-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 pb-20">
      <div className="bg-white dark:bg-gray-900 border-b">
        <div className="max-w-3xl mx-auto px-4 py-6">
          <button onClick={() => navigate(-1)} className="inline-flex items-center text-gray-500 mb-4">
            <ChevronLeft className="w-4 h-4 mr-1" /> Volver
          </button>
          <h1 className="text-2xl font-bold">Editar propiedad</h1>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="card">
            <div className="flex items-center gap-3 mb-6">
              <House className="w-5 h-5 text-rose-600" />
              <h2 className="font-bold">Información básica</h2>
            </div>
            <div className="space-y-4">
              <input
                required
                className="input-field"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-4">
                <select
                  className="input-field"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as 'sale' | 'rent' })}
                >
                  <option value="sale">Venta</option>
                  <option value="rent">Alquiler</option>
                </select>
                <select
                  className="input-field"
                  value={form.property_type}
                  onChange={(e) =>
                    setForm({ ...form, property_type: e.target.value as typeof form.property_type })
                  }
                >
                  <option value="house">Casa</option>
                  <option value="apartment">Apartamento</option>
                  <option value="studio">Apartaestudio (habitación)</option>
                  <option value="lot">Lote</option>
                  <option value="commercial">Local</option>
                  <option value="farm">Finca</option>
                </select>
              </div>
              <LocationPicker value={locationValue} onChange={setLocationValue} />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center gap-3 mb-4">
              <DollarSign className="w-5 h-5 text-green-600" />
              <h2 className="font-bold">Precio</h2>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Precio *</label>
                <CurrencyInput
                  required
                  value={form.price}
                  onValueChange={(digits) => setForm({ ...form, price: digits })}
                  placeholder="$ 800.000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Moneda</label>
                <select
                  className="input-field"
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                >
                  <option value="COP">COP</option>
                  <option value="USD">USD</option>
                </select>
              </div>
            </div>
          </div>

          <div className="card">
            <FileText className="w-5 h-5 text-violet-600 mb-4" />
            <textarea
              required
              rows={5}
              className="input-field"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="card">
            <h2 className="font-bold mb-4 flex items-center gap-2">
              <ImagePlus className="w-5 h-5 text-orange-600" /> Fotos de la propiedad (Máximo 5)
            </h2>
            <ImageGalleryUploader
              id="listing-images-edit"
              value={images}
              onChange={setImages}
            />
          </div>

          <div className="card space-y-4">
            <input
              className="input-field"
              placeholder="Contacto"
              value={form.contact_name}
              onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Teléfono"
              value={form.contact_phone}
              onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Email"
              value={form.contact_email}
              onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
            />
          </div>

          <div className="flex gap-4">
            <button type="button" onClick={() => navigate(-1)} className="flex-1 btn-secondary py-3">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={updateListing.isPending}
              className="flex-1 btn-primary py-3 disabled:opacity-50"
            >
              {updateListing.isPending ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditListing;
