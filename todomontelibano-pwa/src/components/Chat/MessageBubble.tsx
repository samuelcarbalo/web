import React from 'react';
import { AlertCircle, CheckCheck, Clock } from 'lucide-react';
import type { Message } from '../../types/chat';
import { useAuthStore } from '../../store/authStore';

interface MessageBubbleProps {
  message: Message;
  onRetry?: (message: Message) => void;
}

const formatTime = (dateStr: string) => {
  const date = new Date(dateStr);
  return date.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
};

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onRetry }) => {
  const userId = useAuthStore((state) => state.user?.id);
  const isOwn = userId ? message.sender?.id === userId : message.is_own;
  const status = message.status ?? (isOwn ? 'sent' : undefined);

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-3`}>
      <div
        className={`max-w-[75%] sm:max-w-[65%] px-4 py-2.5 rounded-3xl ${
          isOwn
            ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-br-md'
            : 'card-static py-2.5 rounded-bl-md'
        }`}
      >
        {!isOwn && (
          <p className="text-xs font-semibold text-violet-600 dark:text-violet-400 mb-1">
            {message.sender.full_name || message.sender.username}
          </p>
        )}
        <p className="text-sm whitespace-pre-wrap break-words">{message.body}</p>
        <div
          className={`flex items-center gap-1 mt-1 ${
            isOwn ? 'justify-end text-violet-200' : 'justify-end text-gray-400'
          }`}
        >
          {message.is_edited && (
            <span className="text-[10px] italic mr-1">editado</span>
          )}
          <span className="text-[10px]">{formatTime(message.created_at)}</span>
          {isOwn && status === 'sending' && (
            <Clock className="w-3 h-3 animate-pulse opacity-80" aria-label="Enviando" />
          )}
          {isOwn && status === 'sent' && <CheckCheck className="w-3 h-3" aria-label="Enviado" />}
          {isOwn && status === 'error' && (
            <AlertCircle className="w-3 h-3 text-red-200" aria-label="No se envió" />
          )}
        </div>
        {isOwn && status === 'error' && (
          <button
            type="button"
            onClick={() => onRetry?.(message)}
            className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-white/25"
          >
            <AlertCircle className="w-3 h-3" />
            Reintentar
          </button>
        )}
      </div>
    </div>
  );
};

export default MessageBubble;
