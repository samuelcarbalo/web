import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Briefcase, Home, ExternalLink } from 'lucide-react';
import type { Conversation, ConversationContext } from '../../types/chat';
import { isSafeInternalPath } from '../../lib/authRedirect';

interface ChatHeaderProps {
  conversation: Conversation;
  isTyping?: boolean;
  typingUsername?: string;
  onBack?: () => void;
  showBack?: boolean;
}

const contextIcon = (type: string) => {
  if (type === 'job' || type === 'job_application') return Briefcase;
  if (type === 'real_estate') return Home;
  return Briefcase;
};

function sourcePath(ctx: ConversationContext): string | null {
  if (isSafeInternalPath(ctx.url_path)) return ctx.url_path;
  if (ctx.type === 'real_estate' && ctx.id) return `/bienes-raices/${ctx.id}`;
  if (ctx.type === 'job' && ctx.id) return `/empleos/${ctx.id}`;
  if (ctx.type === 'job_application' && ctx.offer_id) return `/empleos/${ctx.offer_id}`;
  return null;
}

function sourceLabel(type: string) {
  if (type === 'real_estate') {
    return { short: 'Ver propiedad', full: 'Ver propiedad de origen' };
  }
  return { short: 'Ver publicación', full: 'Ver publicación de origen' };
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
  conversation,
  isTyping,
  typingUsername,
  onBack,
  showBack = false,
}) => {
  const other = conversation.other_participant;
  const ctx = conversation.context;
  const path = ctx ? sourcePath(ctx) : null;
  const Icon = ctx ? contextIcon(ctx.type) : Briefcase;
  const label = ctx ? sourceLabel(ctx.type) : sourceLabel('general');

  const sourceLink = path ? (
    <Link
      to={path}
      title={label.full}
      aria-label={label.full}
      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 p-2 text-xs font-semibold text-violet-700 transition-colors hover:bg-violet-100 sm:px-3 sm:py-1.5 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-200 dark:hover:bg-violet-900/50"
    >
      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span className="hidden whitespace-nowrap sm:inline">{label.short}</span>
    </Link>
  ) : null;

  return (
    <div className="flex items-center gap-3 border-b border-gray-200/80 bg-white/80 px-4 py-3 backdrop-blur-xl dark:border-gray-800/80 dark:bg-gray-900/80">
      {showBack && onBack && (
        <button
          onClick={onBack}
          className="rounded-full p-2 transition-colors hover:bg-gray-100 lg:hidden dark:hover:bg-gray-800"
          aria-label="Volver"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
      )}

      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-sm font-bold text-white">
        {(other?.full_name || other?.username || '?').charAt(0).toUpperCase()}
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="truncate font-bold text-gray-900 dark:text-white">
          {other?.full_name || other?.username || conversation.subject}
        </h3>
        {isTyping ? (
          <p className="animate-pulse text-xs text-violet-600 dark:text-violet-400">
            {typingUsername} está escribiendo...
          </p>
        ) : ctx && path ? (
          <Link
            to={path}
            title={label.full}
            className="flex min-w-0 items-center gap-1 text-xs font-medium text-violet-700 hover:underline dark:text-violet-300"
          >
            <Icon className="h-3 w-3 shrink-0" aria-hidden />
            <span className="truncate">{ctx.title}</span>
          </Link>
        ) : ctx ? (
          <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
            <Icon className="h-3 w-3 shrink-0" />
            <span className="truncate">{ctx.title}</span>
          </div>
        ) : (
          <p className="truncate text-xs text-gray-500 dark:text-gray-400">
            {conversation.subject}
          </p>
        )}
      </div>

      {sourceLink}
    </div>
  );
};

export default ChatHeader;
