import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface PortfolioLightboxSlide {
  url: string;
  alt: string;
  caption?: string;
}

interface PortfolioLightboxModalProps {
  slides: PortfolioLightboxSlide[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  onClose: () => void;
  projectTitle: string;
}

export function PortfolioLightboxModal({
  slides,
  activeIndex,
  onChangeIndex,
  onClose,
  projectTitle,
}: PortfolioLightboxModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const slide = slides[activeIndex];

  useEffect(() => {
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight' && slides.length > 1) {
        e.preventDefault();
        onChangeIndex((activeIndex + 1) % slides.length);
      } else if (e.key === 'ArrowLeft' && slides.length > 1) {
        e.preventDefault();
        onChangeIndex((activeIndex - 1 + slides.length) % slides.length);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      prevFocusRef.current?.focus();
    };
  }, [activeIndex, onChangeIndex, onClose, slides.length]);

  if (!slide) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${projectTitle} screenshot viewer`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#001821]/92 p-4 sm:p-6 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-6xl max-h-[92vh] flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4 text-white">
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{projectTitle}</p>
            {slides.length > 1 && (
              <p className="text-xs font-mono text-white/75 tabular-nums">
                Image {activeIndex + 1} of {slides.length}
              </p>
            )}
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close image viewer"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-[#001118]">
          <img
            src={slide.url}
            alt={slide.alt}
            referrerPolicy="no-referrer"
            className="max-h-[74vh] w-auto max-w-full object-contain"
          />

          {slides.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={() => onChangeIndex((activeIndex - 1 + slides.length) % slides.length)}
                className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/25 bg-[#001821]/80 text-white hover:bg-[#00749c] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4]"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={() => onChangeIndex((activeIndex + 1) % slides.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/25 bg-[#001821]/80 text-white hover:bg-[#00749c] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4]"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {slide.caption && (
          <p className="text-center text-xs sm:text-sm text-white/85 px-2">
            {slide.caption}
          </p>
        )}
      </div>
    </div>
  );
}
