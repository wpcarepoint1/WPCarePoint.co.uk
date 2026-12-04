interface CareBotStatusProps {
  online: boolean;
  aiConfigured: boolean;
  onlineLabel: string;
  standbyLabel: string;
  offlineLabel: string;
}

export function CareBotStatus({
  online,
  aiConfigured,
  onlineLabel,
  standbyLabel,
  offlineLabel,
}: CareBotStatusProps) {
  const dotClass = !online
    ? 'bg-amber-400'
    : aiConfigured
    ? 'bg-emerald-400'
    : 'bg-sky-300';
  const label = !online
    ? offlineLabel
    : aiConfigured
    ? onlineLabel
    : standbyLabel;

  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#cfe8f0]">
      <span
        className={`inline-block w-2 h-2 rounded-full ${dotClass}`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}
