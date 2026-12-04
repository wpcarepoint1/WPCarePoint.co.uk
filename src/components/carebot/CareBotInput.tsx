import { Send } from 'lucide-react';
import { type FormEvent, type KeyboardEvent, useRef } from 'react';
import { CAREBOT_COPY } from './carebot.config';

interface CareBotInputProps {
  value: string;
  loading: boolean;
  onChange: (value: string) => void;
  onSubmit: (text: string) => void;
}

export function CareBotInput({
  value,
  loading,
  onChange,
  onSubmit,
}: CareBotInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || loading) return;
    onSubmit(trimmed);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const trimmed = value.trim();
      if (!trimmed || loading) return;
      onSubmit(trimmed);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="shrink-0 border-t border-[#d4e0e6] bg-white px-3.5 py-2.5 flex items-center gap-2"
    >
      <label htmlFor="carebot-message-input" className="sr-only">
        {CAREBOT_COPY.inputPlaceholder}
      </label>
      <input
        ref={inputRef}
        id="carebot-message-input"
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        maxLength={1200}
        placeholder={CAREBOT_COPY.inputPlaceholder}
        className="flex-1 min-w-0 rounded-xl border border-[#c8d8e0] bg-[#f7f9fa] px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#5c7480] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
      />
      <button
        type="submit"
        disabled={loading || value.trim().length < 2}
        aria-label={CAREBOT_COPY.sendLabel}
        className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-xl bg-[#00749c] hover:bg-[#00b2d4] text-white hover:text-[#003b4f] transition-colors disabled:opacity-45 disabled:hover:bg-[#00749c] disabled:hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-1"
      >
        <Send className="w-4 h-4" aria-hidden="true" />
      </button>
    </form>
  );
}
