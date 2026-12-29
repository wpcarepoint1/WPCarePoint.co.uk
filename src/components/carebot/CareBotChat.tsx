import { useEffect, useRef, useState } from 'react';
import { CAREBOT_COPY } from './carebot.config';
import { CareBotHeader } from './CareBotHeader';
import { CareBotInput } from './CareBotInput';
import { CareBotMessage } from './CareBotMessage';
import { CareBotQuickQuestions } from './CareBotQuickQuestions';
import { CareBotTypingIndicator } from './CareBotTypingIndicator';
import type {
  CareBotMessageItem,
  CareBotPublicStatus,
} from './carebot.types';

interface CareBotChatProps {
  open: boolean;
  minimised: boolean;
  status: CareBotPublicStatus;
  currentPath: string;
  welcomeMessage?: string;
  quickPrompts?: string[];
  contactEmail?: string;
  onNavigatePath: (path: string) => void;
  onMinimise: () => void;
  onClose: () => void;
}

function createWelcomeMessage(text: string): CareBotMessageItem {
  return {
    id: `welcome-${Date.now()}`,
    role: 'assistant',
    text: text || CAREBOT_COPY.welcomeMessage,
    timestamp: new Date().toISOString(),
  };
}

export default function CareBotChat({
  open,
  minimised,
  status,
  currentPath,
  welcomeMessage = CAREBOT_COPY.welcomeMessage,
  quickPrompts,
  contactEmail = 'wpcarepoint@gmail.com',
  onNavigatePath,
  onMinimise,
  onClose,
}: CareBotChatProps) {
  const [messages, setMessages] = useState<CareBotMessageItem[]>(() => [
    createWelcomeMessage(welcomeMessage),
  ]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const scrollRegionRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (hasInteracted) return;
    setMessages((prev) => {
      if (prev.length === 1 && prev[0]?.id.startsWith('welcome-')) {
        if (prev[0].text === welcomeMessage) return prev;
        return [{ ...prev[0], text: welcomeMessage || CAREBOT_COPY.welcomeMessage }];
      }
      return prev;
    });
  }, [hasInteracted, welcomeMessage]);

  // Auto-scroll conversation cleanly
  useEffect(() => {
    const el = scrollRegionRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, loading, open, minimised]);

  // Focus the chat input cleanly on open and allow Escape to close the dialog
  useEffect(() => {
    if (!open || minimised) return;
    const rafId = window.requestAnimationFrame(() => {
      document.getElementById('carebot-message-input')?.focus();
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, minimised, onClose]);

  if (!open || minimised) {
    return null;
  }

  const handleClearChat = () => {
    setHasInteracted(false);
    setMessages([createWelcomeMessage(welcomeMessage)]);
    setInputValue('');
  };

  const sendQuestion = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    setHasInteracted(true);
    setInputValue('');

    const userMsg: CareBotMessageItem = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    const historySnapshot = messages
      .filter((m) => !m.isError)
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await fetch('/api/carebot/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: historySnapshot,
          region: 'uk',
          language: 'en',
          currentPath,
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        citations?: CareBotMessageItem['citations'];
        suggestedFollowUps?: string[];
        offerLeadCapture?: boolean;
        offerHumanHandover?: boolean;
        blockedBySecurityPolicy?: boolean;
        handoverDetails?: CareBotMessageItem['handoverDetails'];
        error?: string;
        fallbackContact?: {
          email?: string;
          contactPath?: string;
        };
      };

      if (!res.ok || !data.reply) {
        const errText =
          data.error ||
          `CareBot AI could not complete this request right now. You can submit a scoping enquiry below or email ${contactEmail}.`;
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text: errText,
            timestamp: new Date().toISOString(),
            isError: true,
            retryPayload: text,
            offerHumanHandover: true,
            offerLeadCapture: true,
            handoverDetails: {
              email: data.fallbackContact?.email || contactEmail,
              contactPath: data.fallbackContact?.contactPath || '/contact/',
              consultationUrl: 'https://wpcarepoint.co.uk/contact/',
              note: `Direct written scoping via /contact/ or ${contactEmail}.`,
            },
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'assistant',
          text: data.reply || '',
          timestamp: new Date().toISOString(),
          citations: data.citations,
          suggestedFollowUps: data.suggestedFollowUps,
          offerLeadCapture: data.offerLeadCapture,
          offerHumanHandover: data.offerHumanHandover,
          blockedBySecurityPolicy: data.blockedBySecurityPolicy,
          handoverDetails: data.handoverDetails,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: `Network interruption prevented reaching CareBot AI. Retry below or reach WPCarePoint directly via /contact/ or ${contactEmail}.`,
          timestamp: new Date().toISOString(),
          isError: true,
          retryPayload: text,
          offerHumanHandover: true,
          offerLeadCapture: true,
          handoverDetails: {
            email: contactEmail,
            contactPath: '/contact/',
            consultationUrl: 'https://wpcarepoint.co.uk/contact/',
            note: `Direct written scoping via /contact/ or ${contactEmail}.`,
          },
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      ref={dialogRef}
      id="carebot-dialog"
      role="dialog"
      aria-modal="false"
      aria-labelledby="carebot-dialog-title"
      className="fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-50 sm:w-[410px] h-[min(78vh,620px)] flex flex-col rounded-3xl border border-[#b9ccd6] bg-[#f7f9fa] shadow-[0_24px_64px_-16px_rgba(0,59,79,0.42)] overflow-hidden"
    >
      <CareBotHeader
        online={status.online}
        aiConfigured={status.aiConfigured}
        onClearChat={handleClearChat}
        onMinimise={onMinimise}
        onClose={onClose}
      />

      <div
        ref={scrollRegionRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        className="flex-1 overflow-y-auto px-4 py-3.5 flex flex-col gap-3"
      >
        {messages.map((msg) => (
          <CareBotMessage
            key={msg.id}
            message={msg}
            currentPath={currentPath}
            loading={loading}
            onNavigatePath={(path) => {
              onNavigatePath(path);
              onMinimise();
            }}
            onFollowUpClick={(q) => void sendQuestion(q)}
            onRetry={(payload) => void sendQuestion(payload)}
          />
        ))}

        {!hasInteracted && (
          <CareBotQuickQuestions
            disabled={loading}
            questions={quickPrompts}
            onSelectQuestion={(q) => void sendQuestion(q)}
          />
        )}

        {loading && <CareBotTypingIndicator label={CAREBOT_COPY.typingLabel} />}
      </div>

      <CareBotInput
        value={inputValue}
        loading={loading}
        onChange={setInputValue}
        onSubmit={(q) => void sendQuestion(q)}
      />
    </section>
  );
}
