import type { Notification } from '../types/notification';

let activeConversationId: string | null = null;

export function setActiveConversationId(id: string | null) {
  activeConversationId = id;
}

export function getActiveConversationId() {
  return activeConversationId;
}

export function conversationIdFromNotification(
  notification: Pick<Notification, 'type' | 'extra_data'>,
): string | null {
  if (notification.type !== 'chat_message') return null;
  const explicit = notification.extra_data?.conversation_id;
  if (explicit) return String(explicit);
  const link = notification.extra_data?.link || '';
  const match = link.match(/\/messages\/([0-9a-f-]{36})/i);
  return match?.[1] ?? null;
}

/** La conversación está en pantalla y la pestaña tiene el foco. */
export function isFocusedOnConversation(conversationId: string | null | undefined) {
  if (!conversationId || !activeConversationId) return false;
  if (activeConversationId !== String(conversationId)) return false;
  return typeof document === 'undefined' || document.visibilityState === 'visible';
}
