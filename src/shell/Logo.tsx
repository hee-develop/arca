/** 파비콘(public/favicon.svg)과 같은 벡터 마크 — 스위스 4-타일 도구함 */
export default function Logo({ className = 'logo' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" role="img" aria-label="arca">
      <defs>
        <clipPath id="arca-logo-clip">
          <rect width="64" height="64" rx="8" />
        </clipPath>
      </defs>
      <g clipPath="url(#arca-logo-clip)">
        <rect width="64" height="64" fill="#141413" />
        <rect x="15" y="15" width="15" height="15" rx="2" fill="#f5f3ee" />
        <rect x="34" y="15" width="15" height="15" rx="2" fill="#16653c" />
        <rect x="15" y="34" width="15" height="15" rx="2" fill="#f5f3ee" fillOpacity="0.38" />
        <rect x="34" y="34" width="15" height="15" rx="2" fill="#f5f3ee" />
      </g>
      <rect
        x="0.75"
        y="0.75"
        width="62.5"
        height="62.5"
        rx="7.25"
        fill="none"
        stroke="#f5f3ee"
        strokeOpacity="0.14"
        strokeWidth="1.5"
      />
    </svg>
  )
}
