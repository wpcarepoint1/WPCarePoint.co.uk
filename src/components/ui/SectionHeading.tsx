import type { ReactNode } from 'react';
import { FadeInUpOnScroll } from '../MotionPrimitives';
import { ScrollReveal } from './ScrollReveal';

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  tone?: 'light' | 'dark';
  revealMode?: 'fade' | 'scroll-reveal' | 'none';
  actions?: ReactNode;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  tone = 'light',
  revealMode = 'fade',
  actions,
  className = '',
}: SectionHeadingProps) {
  const isCentered = align === 'center';
  const eyebrowColor = tone === 'dark' ? 'text-[#5ce1f7]' : 'text-[#00749c]';
  const ruleColor = tone === 'dark' ? 'bg-white/20' : 'bg-[#dde6eb]';
  const titleColor = tone === 'dark' ? 'text-white' : 'text-[#003b4f]';
  const descColor = tone === 'dark' ? 'text-white/80' : 'text-[#57626c]';

  const layoutClasses = `flex flex-col ${
    isCentered
      ? 'text-center items-center mx-auto max-w-3xl gap-5'
      : actions
      ? 'lg:flex-row lg:items-end lg:justify-between gap-6'
      : 'gap-3'
  } ${className}`.trim();

  const innerContent = (
    <>
      <div className={isCentered ? 'max-w-2xl flex flex-col items-center' : 'max-w-2xl'}>
        {isCentered ? (
          <div className="inline-flex items-center gap-3.5">
            <span aria-hidden="true" className={`wpc-rule-draw h-px w-8 ${ruleColor}`} />
            <p className={`text-xs font-mono font-semibold tracking-[0.14em] uppercase ${eyebrowColor}`}>
              {eyebrow}
            </p>
            <span aria-hidden="true" className={`wpc-rule-draw h-px w-8 ${ruleColor}`} />
          </div>
        ) : (
          <div className="inline-flex items-center gap-3">
            <span aria-hidden="true" className={`wpc-rule-draw h-px w-6 ${ruleColor}`} />
            <p className={`text-xs font-mono font-semibold tracking-[0.12em] uppercase ${eyebrowColor}`}>
              {eyebrow}
            </p>
          </div>
        )}

        <h2
          className={`text-3xl sm:text-4xl lg:text-[2.55rem] font-semibold tracking-[-0.03em] leading-[1.1] mt-3 text-balance ${titleColor}`}
        >
          {title}
        </h2>
        {description && (
          <p className={`text-base sm:text-[17px] mt-4 leading-relaxed text-balance ${descColor}`}>
            {description}
          </p>
        )}
      </div>
      {actions && <div className={`shrink-0 ${isCentered ? 'pt-1' : ''}`}>{actions}</div>}
    </>
  );

  if (revealMode === 'none') {
    return <div className={layoutClasses}>{innerContent}</div>;
  }

  if (revealMode === 'scroll-reveal') {
    return (
      <ScrollReveal
        enableBlur
        blurStrength={2}
        baseOpacity={0.22}
        baseRotation={1.2}
        className={layoutClasses}
      >
        {innerContent}
      </ScrollReveal>
    );
  }

  return <FadeInUpOnScroll className={layoutClasses}>{innerContent}</FadeInUpOnScroll>;
}
