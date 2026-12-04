import { Minus, RotateCcw, X } from 'lucide-react';
import { CAREBOT_COPY } from './carebot.config';
import { CareBotMascotMini } from './CareBotMascotMini';
import { CareBotStatus } from './CareBotStatus';

interface CareBotHeaderProps {
  online: boolean;
  aiConfigured: boolean;
  onClearChat: () => void;
  onMinimise: () => void;
  onClose: () => void;
}

export function CareBotHeader({
  online,
  aiConfigured,
  onClearChat,
  onMinimise,
  onClose,
}: CareBotHeaderProps) {
  return (
    <header className="shrink-0 bg-[#003b4f] text-white px-4 py-3 border-b border-[#005570]">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <CareBotMascotMini enable3d={false} paused={false} size="header" />
          <div className="min-w-0">
            <h2
              id="carebot-dialog-title"
              className="text-sm font-semibold tracking-tight text-white truncate"
            >
              {CAREBOT_COPY.assistantName}
            </h2>
            <p className="text-[11px] text-[#b4dce8] truncate">
              {CAREBOT_COPY.assistantSubtitle}
            </p>
            <div className="mt-0.5">
              <CareBotStatus
                online={online}
                aiConfigured={aiConfigured}
                onlineLabel={CAREBOT_COPY.onlineLabel}
                standbyLabel={CAREBOT_COPY.standbyLabel}
                offlineLabel={CAREBOT_COPY.offlineLabel}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onClearChat}
            aria-label={CAREBOT_COPY.clearLabel}
            title={CAREBOT_COPY.clearLabel}
            className="p-2 rounded-lg text-[#cfe8f0] hover:text-white hover:bg-[#005570] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4]"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onMinimise}
            aria-label={CAREBOT_COPY.minimiseLabel}
            title={CAREBOT_COPY.minimiseLabel}
            className="p-2 rounded-lg text-[#cfe8f0] hover:text-white hover:bg-[#005570] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4]"
          >
            <Minus className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={CAREBOT_COPY.closeLabel}
            title={CAREBOT_COPY.closeLabel}
            className="p-2 rounded-lg text-[#cfe8f0] hover:text-white hover:bg-[#005570] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
