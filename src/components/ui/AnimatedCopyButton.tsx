import { useEffect, useRef, useState, type RefObject } from 'react';
import { Check, Copy } from 'lucide-react';

export interface AnimatedCopyButtonProps {
  textToCopy: string;
  label?: string;
  copiedLabel?: string;
  manualLabel?: string;
  variant?: 'secondary' | 'ghostOnDark' | 'subtle' | 'subtleOnDark';
  size?: 'sm' | 'md' | 'lg';
  fallbackRef?: RefObject<HTMLElement | null>;
  className?: string;
  ariaLabel?: string;
}

const VARIANT_CLASSES: Record<
  NonNullable<AnimatedCopyButtonProps['variant']>,
  { idle: string; copied: string; iconWrapIdle: string; iconWrapCopied: string }
> = {
  secondary: {
    idle: 'bg-white text-[#003b4f] border border-[#c9d7df] hover:border-[#00749c] hover:text-[#00749c] hover:bg-[#f2f7f9] shadow-[0_1px_2px_rgba(0,59,79,0.06)] focus-visible:ring-[#00749c] focus-visible:ring-offset-white',
    copied:
      'bg-[#eff8fb] text-[#003b4f] border border-[#00749c] shadow-[0_6px_18px_-10px_rgba(0,116,156,0.35)] focus-visible:ring-[#00749c] focus-visible:ring-offset-white',
    iconWrapIdle: 'text-[#00749c]',
    iconWrapCopied: 'text-[#00749c]',
  },
  ghostOnDark: {
    idle: 'bg-white/[0.06] text-white border border-white/25 hover:bg-white/[0.14] hover:border-white/50 focus-visible:ring-[#00b2d4] focus-visible:ring-offset-[#003b4f]',
    copied:
      'bg-[#00b2d4]/20 text-white border border-[#00b2d4]/80 shadow-[0_8px_22px_-12px_rgba(0,178,212,0.45)] focus-visible:ring-[#00b2d4] focus-visible:ring-offset-[#003b4f]',
    iconWrapIdle: 'text-[#00b2d4]',
    iconWrapCopied: 'text-[#00b2d4]',
  },
  subtle: {
    idle: 'bg-[#f7f9fa] text-[#003b4f] border border-[#dde6eb] hover:border-[#00749c] hover:text-[#00749c] hover:bg-[#f2f7f9] focus-visible:ring-[#00749c] focus-visible:ring-offset-white',
    copied:
      'bg-[#eff8fb] text-[#00749c] border border-[#00749c] focus-visible:ring-[#00749c] focus-visible:ring-offset-white',
    iconWrapIdle: 'text-[#00749c]',
    iconWrapCopied: 'text-[#00749c]',
  },
  subtleOnDark: {
    idle: 'bg-white/[0.06] text-white/85 border border-white/20 hover:bg-white/15 hover:border-[#00b2d4] hover:text-white focus-visible:ring-[#00b2d4] focus-visible:ring-offset-[#003b4f]',
    copied:
      'bg-[#00b2d4]/20 text-white border border-[#00b2d4] focus-visible:ring-[#00b2d4] focus-visible:ring-offset-[#003b4f]',
    iconWrapIdle: 'text-[#00b2d4]',
    iconWrapCopied: 'text-[#00b2d4]',
  },
};

const SIZE_CLASSES: Record<NonNullable<AnimatedCopyButtonProps['size']>, string> = {
  sm: 'min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 text-xs gap-2',
  md: 'min-h-[44px] px-5 py-2.5 text-sm gap-2',
  lg: 'min-h-[48px] px-6 py-3 text-sm sm:text-base gap-2.5',
};

export function AnimatedCopyButton({
  textToCopy,
  label = 'Copy',
  copiedLabel = 'Copied',
  manualLabel = 'Selected — Press Ctrl+C',
  variant = 'secondary',
  size = 'md',
  fallbackRef,
  className = '',
  ariaLabel,
}: AnimatedCopyButtonProps) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const scheduleReset = (ms: number) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setStatus('idle'), ms);
  };

  const handleCopy = async () => {
    let success = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(textToCopy);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      try {
        const ta = document.createElement('textarea');
        ta.value = textToCopy;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '0';
        ta.style.left = '0';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus({ preventScroll: true });
        ta.select();
        ta.setSelectionRange(0, textToCopy.length);
        success = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        success = false;
      }
    }

    if (success) {
      setStatus('copied');
      scheduleReset(2600);
      return;
    }

    if (fallbackRef?.current && window.getSelection) {
      try {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(fallbackRef.current);
        selection?.removeAllRanges();
        selection?.addRange(range);
      } catch {
        // Ignore selection errors in restricted environments
      }
    }
    setStatus('manual');
    scheduleReset(4000);
  };

  const styles = VARIANT_CLASSES[variant];
  const isCopied = status === 'copied';
  const isManual = status === 'manual';
  const srStatus = isCopied
    ? `${copiedLabel}: ${textToCopy}`
    : isManual
      ? manualLabel
      : '';

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={ariaLabel}
      data-copied={isCopied ? 'true' : 'false'}
      className={`group relative inline-flex items-center justify-center rounded-full font-semibold whitespace-nowrap transition-all duration-200 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 cursor-pointer ${
        SIZE_CLASSES[size]
      } ${isCopied ? styles.copied : styles.idle} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`relative inline-flex h-4 w-4 shrink-0 items-center justify-center ${
          isCopied ? styles.iconWrapCopied : styles.iconWrapIdle
        }`}
      >
        <Copy
          className={`absolute h-4 w-4 transition-all duration-200 ease-out motion-reduce:transition-none ${
            isCopied
              ? 'scale-50 opacity-0 rotate-12'
              : 'scale-100 opacity-100 rotate-0 group-hover:scale-110'
          }`}
        />
        <Check
          className={`absolute h-4 w-4 transition-all duration-200 ease-out motion-reduce:transition-none ${
            isCopied ? 'scale-100 opacity-100 rotate-0' : 'scale-50 opacity-0 -rotate-12'
          }`}
        />
      </span>
      <span className="transition-opacity duration-150">
        {isCopied ? copiedLabel : isManual ? manualLabel : label}
      </span>
      <span className="sr-only" role="status" aria-live="polite">
        {srStatus}
      </span>
    </button>
  );
}
