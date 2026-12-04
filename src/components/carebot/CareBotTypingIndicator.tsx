interface CareBotTypingIndicatorProps {
  label: string;
}

export function CareBotTypingIndicator({ label }: CareBotTypingIndicatorProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2.5 self-start rounded-2xl rounded-bl-sm border border-[#d4e0e6] bg-white px-3.5 py-2.5 text-xs text-[#4a6572] shadow-xs"
    >
      <span className="inline-flex items-center gap-1" aria-hidden="true">
        <span className="w-1.5 h-1.5 rounded-full bg-[#00749c] motion-safe:animate-bounce" />
        <span
          className="w-1.5 h-1.5 rounded-full bg-[#00749c] motion-safe:animate-bounce"
          style={{ animationDelay: '120ms' }}
        />
        <span
          className="w-1.5 h-1.5 rounded-full bg-[#00b2d4] motion-safe:animate-bounce"
          style={{ animationDelay: '240ms' }}
        />
      </span>
      <span>{label}</span>
    </div>
  );
}
