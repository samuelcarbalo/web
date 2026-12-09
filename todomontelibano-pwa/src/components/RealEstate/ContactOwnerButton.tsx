import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { useStartRealEstateChat } from '../../hooks/useChat';
import Modal from '../UI/Modal';
import Toast from '../UI/Toast';

export const DEFAULT_CONTACT_MESSAGE =
  'Hola, estoy interesado en esta propiedad. ¿Podríamos agendar una visita?';

interface ContactOwnerButtonProps {
  offerId: string;
  ownerName?: string;
  listingTitle?: string;
  className?: string;
}

function contactBody(draft: string, listingTitle?: string): string {
  const text = draft.trim() || DEFAULT_CONTACT_MESSAGE;
  const title = (listingTitle || '').trim();
  if (!title || text.includes(title)) return text;
  return `${text}\n\nPropiedad: ${title}`;
}

function sendErrorMessage(error: unknown): string {
  const data = (error as { response?: { data?: { error?: unknown } } })?.response?.data;
  if (typeof data?.error === 'string' && data.error.trim()) return data.error;
  return 'No pudimos enviar el mensaje. Intenta de nuevo.';
}

const ContactOwnerButton: React.FC<ContactOwnerButtonProps> = ({
  offerId,
  ownerName,
  listingTitle,
  className = 'w-full btn-primary font-bold py-3 text-sm rounded-3xl',
}) => {
  const navigate = useNavigate();
  const startChat = useStartRealEstateChat();
  const [showModal, setShowModal] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (startChat.isPending) return;
    setError('');
    const finalMessage = contactBody(message, listingTitle);
    startChat.mutate(
      { offer_id: offerId, initial_message: finalMessage },
      {
        onSuccess: (conversation) => {
          setToast('Mensaje enviado al anunciante');
          window.setTimeout(() => {
            setShowModal(false);
            setMessage('');
            navigate(`/messages/${conversation.id}`);
          }, 700);
        },
        onError: (err) => {
          setError(sendErrorMessage(err));
        },
      }
    );
  };

  return (
    <>
      <button onClick={() => setShowModal(true)} className={className}>
        <MessageSquare className="w-4 h-4 mr-2 inline" />
        Contactar propietario
      </button>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={`Contactar a ${ownerName || 'el propietario'}`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Envía un mensaje para consultar sobre la propiedad, negociar precio o coordinar una visita.
          </p>
          <textarea
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={startChat.isPending}
            className="input-field disabled:opacity-60"
            placeholder={DEFAULT_CONTACT_MESSAGE}
          />
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Si lo dejas vacío, enviaremos el texto de ejemplo.
          </p>
          {error && (
            <p className="text-sm font-medium text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          )}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              disabled={startChat.isPending}
              className="flex-1 btn-secondary disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={startChat.isPending}
              aria-busy={startChat.isPending}
              className="flex-1 btn-primary disabled:opacity-50"
            >
              {startChat.isPending ? 'Enviando...' : 'Enviar mensaje'}
            </button>
          </div>
        </form>
      </Modal>
      {toast && <Toast message={toast} onClose={() => setToast('')} durationMs={2500} />}
    </>
  );
};

export default ContactOwnerButton;
