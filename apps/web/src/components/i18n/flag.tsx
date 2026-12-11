/**
 * CircularFlag — inline-SVG round flag icon for the language picker.
 *
 * Only the two launch flags (GB + ID) have authored artwork; the rest
 * use a neutral gradient disc stamped with the ISO code so the
 * `coming-soon` list still looks intentional rather than broken.
 *
 * Rendered pure SVG so there is no image loader, no network request,
 * and no FOUC — critical for the chrome's first paint.
 */
import type { LanguageCode } from '@/i18n/config';
import { cn } from '@/lib/utils';

type CircularFlagProps = {
  code: LanguageCode;
  size?: number;
  className?: string;
  decorative?: boolean;
};

export function CircularFlag({
  code,
  size = 24,
  className,
  decorative = true,
}: CircularFlagProps) {
  const commonProps = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    xmlns: 'http://www.w3.org/2000/svg',
    role: decorative ? ('presentation' as const) : ('img' as const),
    'aria-hidden': decorative ? true : undefined,
    className: cn('flex-none', className),
  };

  // GB — simplified Union Jack (round-cropped).
  if (code === 'en') {
    return (
      <svg {...commonProps}>
        <defs>
          <clipPath id="clip-en">
            <circle cx="12" cy="12" r="12" />
          </clipPath>
        </defs>
        <g clipPath="url(#clip-en)">
          <rect width="24" height="24" fill="#012169" />
          {/* White diagonals */}
          <path d="M0,0 L24,24 M24,0 L0,24" stroke="#FFFFFF" strokeWidth="4" />
          {/* Red diagonals */}
          <path d="M0,0 L24,24 M24,0 L0,24" stroke="#C8102E" strokeWidth="1.8" />
          {/* White cross */}
          <path d="M12,0 V24 M0,12 H24" stroke="#FFFFFF" strokeWidth="5" />
          {/* Red cross */}
          <path d="M12,0 V24 M0,12 H24" stroke="#C8102E" strokeWidth="3" />
        </g>
      </svg>
    );
  }

  // ID — red top half + white bottom half.
  if (code === 'id') {
    return (
      <svg {...commonProps}>
        <defs>
          <clipPath id="clip-id">
            <circle cx="12" cy="12" r="12" />
          </clipPath>
        </defs>
        <g clipPath="url(#clip-id)">
          <rect width="24" height="12" fill="#CE1126" />
          <rect y="12" width="24" height="12" fill="#FFFFFF" />
        </g>
      </svg>
    );
  }

  // Generic fallback — gradient disc with uppercase code.
  return (
    <svg {...commonProps}>
      <defs>
        <linearGradient id={`grad-${code}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1f2937" />
          <stop offset="100%" stopColor="#374151" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="12" fill={`url(#grad-${code})`} />
      <text
        x="12"
        y="15"
        textAnchor="middle"
        fontSize="8"
        fontWeight="700"
        fill="#F5F0E6"
        fontFamily="system-ui, sans-serif"
      >
        {code.toUpperCase()}
      </text>
    </svg>
  );
}
