/** 파비콘(public/favicon.svg)과 같은 마크 — 톤온톤 글래스 볼트 */
export default function Logo({ className = 'logo' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" role="img" aria-label="arca">
      <defs>
        <clipPath id="arca-logo-clip">
          <rect width="64" height="64" rx="15" />
        </clipPath>
        <linearGradient id="arca-logo-base" x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0" stopColor="#2c235e" />
          <stop offset="1" stopColor="#141129" />
        </linearGradient>
        <linearGradient id="arca-logo-lid" x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0" stopColor="#8b7dff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#5b46e8" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id="arca-logo-clasp" x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.96" />
          <stop offset="1" stopColor="#d7d2fc" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <g clipPath="url(#arca-logo-clip)">
        <rect width="64" height="64" fill="url(#arca-logo-base)" />
        <rect x="0" y="0" width="64" height="28.5" fill="url(#arca-logo-lid)" />
        <rect x="0" y="0" width="64" height="1.5" fill="#ffffff" fillOpacity="0.22" />
        <rect x="11" y="0" width="5.5" height="64" fill="#ffffff" fillOpacity="0.1" />
        <rect x="47.5" y="0" width="5.5" height="64" fill="#ffffff" fillOpacity="0.1" />
        <rect x="0" y="28.5" width="64" height="4" fill="#0d0a1f" />
        <rect x="0" y="27.8" width="64" height="1.2" fill="#c4b5fd" fillOpacity="0.45" />
        <rect x="20.5" y="19.5" width="23" height="24.5" rx="7.5" fill="#0d0a1f" fillOpacity="0.72" />
        <rect x="22.8" y="21.8" width="18.4" height="19.9" rx="5.5" fill="url(#arca-logo-clasp)" />
        <circle cx="32" cy="29.6" r="3.1" fill="#231957" />
        <path d="M30.6 31.6 H33.4 L34 37.2 H30 Z" fill="#231957" />
        <circle cx="32" cy="29.6" r="1.2" fill="#fbbf24" />
      </g>
      <rect
        x="0.75"
        y="0.75"
        width="62.5"
        height="62.5"
        rx="14.25"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.14"
        strokeWidth="1.5"
      />
    </svg>
  )
}
