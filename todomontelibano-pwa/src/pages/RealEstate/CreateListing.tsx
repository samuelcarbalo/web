import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, House, DollarSign, FileText, ImagePlus } from 'lucide-react';
import { useCreateListing } from '../../hooks/useRealEstate';
import { useAuthStore } from '../../store/authStore';
import InsufficientCreditsAlert from '../../components/Credits/InsufficientCreditsAlert';
import {
  CREDIT_COSTS,
  ROUTES_CREDITS,
  canBypassCreditCheck,
  hasEnoughCreditsFor,
} from '../../config/credits';
import { DEFAULT_PRIVACY_RADIUS_M } from '../../lib/osmLocation';
import { parseCurrencyInput } from '../../lib/currencyFormat';
import ImageGalleryUploader from '../../components/UI/ImageGalleryUploader';
import CurrencyInput from '../../components/UI/CurrencyInput';
import LegalConsent from '../../components/Legal/LegalConsent';
import LocationPicker, {
  type LocationPickerValue,
} from '../../components/RealEstate/LocationPicker';

const CreateListing: React.FC = () => {
  const navigate = useNavigate();
  const createListing = useCreateListing();
  const { user } = useAuthStore();
  const userCredits = user?.credits ?? 0;
  const bypassCredits = canBypassCreditCheck(user);
  const hasEnoughCredits = hasEnoughCreditsFor(user, CREDIT_COSTS.realEstate);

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
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasEnoughCredits) {
      navigate(ROUTES_CREDITS.packages);
      return;
    }
    if (!acceptedTerms) return;
    if (!locationValue.location.trim()) return;
    const price = parseCurrencyInput(form.price);
    if (price <= 0) return;
    const gallery = images.map((url) => url.trim()).filter(Boolean).slice(0, 5);
    createListing.mutate(
      {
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
      { onSuccess: (data) => navigate(`/bienes-raices/${data.id}`) },
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 pb-20">
      <div className="bg-white dark:bg-gray-900 border-b">
        <div className="max-w-3xl mx-auto px-4 py-6">
          <button onClick={() => navigate(-1)} className="inline-flex items-center text-gray-500 mb-4">
            <ChevronLeft className="w-4 h-4 mr-1" /> Volver
          </button>
          <h1 className="text-2xl font-bold">Publicar propiedad</h1>
          <p className="text-gray-500 mt-1">Publica tu inmueble en el portal de Chever</p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8">
        {!bypassCredits && (
          <InsufficientCreditsAlert
            required={CREDIT_COSTS.realEstate}
            available={userCredits}
            actionLabel="publicación de propiedad"
          />
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="card">
            <div className="flex items-center gap-3 mb-6">
              <House className="w-5 h-5 text-rose-600" />
              <h2 className="font-bold">Información básica</h2>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Título *</label>
                <input required className="input-field" value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Ej: Apartamento en el centro" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Operación *</label>
                  <select required className="input-field" value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as 'sale' | 'rent' })}>
                    <option value="sale">Venta</option>
                    <option value="rent">Alquiler</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Tipo de propiedad *</label>
                  <select required className="input-field" value={form.property_type}
                    onChange={(e) => setForm({ ...form, property_type: e.target.value as typeof form.property_type })}>
                    <option value="house">Casa</option>
                    <option value="apartment">Apartamento</option>
                    <option value="studio">Apartaestudio (habitación)</option>
                    <option value="lot">Lote/Terreno</option>
                    <option value="commercial">Local Comercial</option>
                    <option value="farm">Finca</option>
                  </select>
                </div>
              </div>
              <LocationPicker value={locationValue} onChange={setLocationValue} />
            </div>
          </div>

          <div className="card">
            <div className="flex items-center gap-3 mb-6">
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
                <select className="input-field" value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                  <option value="COP">COP</option>
                  <option value="USD">USD</option>
                </select>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center gap-3 mb-6">
              <FileText className="w-5 h-5 text-violet-600" />
              <h2 className="font-bold">Descripción</h2>
            </div>
            <textarea required rows={5} className="input-field" value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe la propiedad, amenidades, estado, etc." />
          </div>

          <div className="card">
            <div className="flex items-center gap-3 mb-6">
              <ImagePlus className="w-5 h-5 text-orange-600" />
              <h2 className="font-bold">Fotos de la propiedad (Máximo 5)</h2>
            </div>
            <ImageGalleryUploader
              id="listing-images"
              value={images}
              onChange={setImages}
            />
          </div>

          <div className="card">
            <h2 className="font-bold mb-4">Datos de contacto</h2>
            <div className="space-y-4">
              <input className="input-field" placeholder="Nombre de contacto" value={form.contact_name}
                onChange={(e) => setForm({ ...form, contact_name: e.target.value })} />
              <input className="input-field" placeholder="Teléfono" value={form.contact_phone}
                onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} />
              <input type="email" className="input-field" placeholder="Email" value={form.contact_email}
                onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
            </div>
          </div>

          <LegalConsent id="listing-terms" accepted={acceptedTerms} onAcceptedChange={setAcceptedTerms} />

          <div className="flex gap-4">
            <button type="button" onClick={() => navigate(-1)} className="flex-1 btn-secondary py-3">Cancelar</button>
            <button type="submit" disabled={createListing.isPending || !hasEnoughCredits || !acceptedTerms}
              className="flex-1 btn-primary py-3 disabled:opacity-50">
              {createListing.isPending
                ? 'Publicando...'
                : bypassCredits
                  ? 'Publicar'
                  : hasEnoughCredits
                    ? 'Publicar (5 🪙)'
                    : 'Créditos insuficientes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateListing;
