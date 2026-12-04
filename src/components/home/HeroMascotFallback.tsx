interface HeroMascotFallbackProps {
  reason?: 'loading' | 'reduced-motion' | 'no-webgl';
}

/**
 * Clean architectural 2D SVG studio companion fallback rendered during SSR,
 * lazy WebGL chunk initialization, prefers-reduced-motion, or non-WebGL contexts.
 * Uses the exact WPCarePoint brand palette (#00749c, #003b4f, #00b2d4, #f7f9fa).
 */
export function HeroMascotFallback({ reason = 'loading' }: HeroMascotFallbackProps) {
  return (
    <div
      className="relative w-full h-full flex items-center justify-center p-6 select-none"
      data-mascot-mode={reason}
    >
      <svg
        viewBox="0 0 360 320"
        className="w-full h-full max-w-[330px] max-h-[290px]"
        role="img"
        aria-label="WPCarePoint architectural studio companion illustration"
      >
        <defs>
          <radialGradient id="wpc-mascot-floor" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#003b4f" stopOpacity="0.24" />
            <stop offset="65%" stopColor="#00749c" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#00749c" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="wpc-ceramic" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="60%" stopColor="#f7f9fa" />
            <stop offset="100%" stopColor="#dde8ee" />
          </linearGradient>
          <linearGradient id="wpc-visor" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#002b3a" />
            <stop offset="100%" stopColor="#00161f" />
          </linearGradient>
          <radialGradient id="wpc-eye-iris" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#001018" />
            <stop offset="46%" stopColor="#001018" />
            <stop offset="56%" stopColor="#00749c" />
            <stop offset="86%" stopColor="#00b2d4" />
            <stop offset="100%" stopColor="#94effc" />
          </radialGradient>
        </defs>

        {/* Grounding contact shadow */}
        <ellipse cx="180" cy="288" rx="92" ry="18" fill="url(#wpc-mascot-floor)" />

        {/* Orbital precision ring */}
        <ellipse
          cx="180"
          cy="176"
          rx="126"
          ry="36"
          transform="rotate(-11 180 176)"
          fill="none"
          stroke="#00b2d4"
          strokeOpacity="0.28"
          strokeWidth="2"
        />

        {/* Pedestal Plinth */}
        <ellipse cx="180" cy="282" rx="64" ry="12" fill="#003b4f" />
        <ellipse cx="180" cy="276" rx="56" ry="9" fill="#d4e0e6" />
        <ellipse
          cx="180"
          cy="279"
          rx="59"
          ry="9.5"
          fill="none"
          stroke="#00b2d4"
          strokeWidth="2"
        />

        {/* Stabiliser Arms */}
        <path
          d="M116 190 C92 198, 92 232, 102 252"
          fill="none"
          stroke="url(#wpc-ceramic)"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <circle cx="103" cy="252" r="9" fill="#00749c" />
        <circle cx="116" cy="190" r="10" fill="#d4e0e6" stroke="#00749c" strokeWidth="3" />

        <path
          d="M244 190 C268 198, 268 232, 258 252"
          fill="none"
          stroke="url(#wpc-ceramic)"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <circle cx="257" cy="252" r="9" fill="#00749c" />
        <circle cx="244" cy="190" r="10" fill="#d4e0e6" stroke="#00749c" strokeWidth="3" />

        {/* Sculpted Torso */}
        <path
          d="M132 184 C132 164, 228 164, 228 184 L220 264 C216 274, 144 274, 140 264 Z"
          fill="url(#wpc-ceramic)"
          stroke="#cfdde4"
          strokeWidth="1.5"
        />
        {/* Chest Badge & W-Chevron */}
        <rect x="150" y="196" width="60" height="40" rx="11" fill="#003b4f" />
        <path
          d="M163 207 L169 207 L174 221 L180 209 L186 221 L191 207 L197 207 L190 227 L184 227 L180 217 L176 227 L170 227 Z"
          fill="#00b2d4"
        />

        {/* Neck Column */}
        <rect x="164" y="148" width="32" height="22" rx="6" fill="#cfdbe1" />
        <rect x="161" y="156" width="38" height="6" rx="3" fill="#003b4f" />

        {/* Ear Sensor Pods */}
        <rect x="86" y="88" width="16" height="36" rx="7" fill="#00749c" />
        <rect x="80" y="94" width="10" height="24" rx="4" fill="#d4e0e6" />
        <rect x="258" y="88" width="16" height="36" rx="7" fill="#00749c" />
        <rect x="270" y="94" width="10" height="24" rx="4" fill="#d4e0e6" />

        {/* Ceramic Head Enclosure */}
        <rect
          x="96"
          y="48"
          width="168"
          height="108"
          rx="42"
          fill="url(#wpc-ceramic)"
          stroke="#cfdde4"
          strokeWidth="2"
        />
        <rect x="150" y="42" width="60" height="8" rx="4" fill="#d4e0e6" />

        {/* Visor Bezel & Smoked Optical Screen */}
        <rect x="110" y="64" width="140" height="76" rx="28" fill="#00749c" />
        <rect x="116" y="69" width="128" height="66" rx="23" fill="url(#wpc-visor)" />

        {/* Subtle Brow Crest */}
        <path
          d="M138 78 Q180 71 222 78"
          fill="none"
          stroke="#00b2d4"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Left & Right Optical Eyes */}
        <circle cx="152" cy="101" r="17" fill="url(#wpc-eye-iris)" />
        <circle cx="146" cy="95" r="4.2" fill="#ffffff" fillOpacity="0.95" />
        <circle cx="157" cy="107" r="2" fill="#d6f8ff" fillOpacity="0.8" />

        <circle cx="208" cy="101" r="17" fill="url(#wpc-eye-iris)" />
        <circle cx="202" cy="95" r="4.2" fill="#ffffff" fillOpacity="0.95" />
        <circle cx="213" cy="107" r="2" fill="#d6f8ff" fillOpacity="0.8" />

        {/* Subtle Friendly Smile Arc */}
        <path
          d="M168 122 Q180 128 192 122"
          fill="none"
          stroke="#00b2d4"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
