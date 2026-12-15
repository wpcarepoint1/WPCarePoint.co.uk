import { MessageSquareText } from 'lucide-react';
import { CareBotMascotMini } from './CareBotMascotMini';

interface CareBotLauncherProps {
  open: boolean;
  minimised: boolean;
  enable3d: boolean;
  launcherLabel?: string;
  launcherSubLabel?: string;
  ariaLabel: string;
  onToggleOpen: () => void;
  onPrefetchChat: () => void;
}

export function CareBotLauncher({
  open,
  minimised,
  enable3d,
  launcherLabel = 'CareBot AI',
  launcherSubLabel = 'Ask CareBot',
  ariaLabel,
  onToggleOpen,
  onPrefetchChat,
}: CareBotLauncherProps) {
  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 pointer-events-none">
      <button
        type="button"
        id="carebot-launcher-btn"
        onClick={onToggleOpen}
        onMouseEnter={onPrefetchChat}
        onFocus={onPrefetchChat}
        aria-label={ariaLabel}
        aria-expanded={open && !minimised}
        aria-controls={open && !minimised ? 'carebot-dialog' : undefined}
        className="pointer-events-auto group relative inline-flex items-center gap-2.5 rounded-full border border-[#4dd4ee]/40 bg-[#003b4f] bg-gradient-to-br from-[#004c66] via-[#003b4f] to-[#002633] text-white p-1 pr-2 shadow-[0_12px_28px_-8px_rgba(0,42,58,0.52),inset_0_1px_0_rgba(255,255,255,0.2)] hover:border-[#7fe8fa]/85 hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-10px_rgba(0,116,156,0.52),inset_0_1px_0_rgba(255,255,255,0.3)] active:translate-y-0 active:scale-[0.985] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] focus-visible:ring-offset-2"
      >
        <CareBotMascotMini
          enable3d={enable3d}
          paused={open && !minimised}
          size="launcher"
        />

        <div className="flex flex-col items-start text-left">
          <span className="text-[13px] font-semibold tracking-[-0.01em] leading-tight text-white whitespace-nowrap">
            {launcherLabel}
          </span>
          <span className="mt-0.5 text-[11px] font-medium leading-tight text-[#a2e7f5] group-hover:text-white transition-colors duration-200 whitespace-nowrap">
            {minimised ? 'Resume chat' : launcherSubLabel}
          </span>
        </div>

        <span
          className="w-8 h-8 rounded-full bg-[#00749c]/70 border border-[#7fe8fa]/25 flex items-center justify-center text-[#c9f4fc] group-hover:bg-[#00b2d4] group-hover:border-[#00b2d4] group-hover:text-[#002836] group-hover:scale-105 transition-all duration-200 shrink-0"
          aria-hidden="true"
        >
          <MessageSquareText className="w-3.5 h-3.5" />
        </span>
      </button>
    </div>
  );
}
