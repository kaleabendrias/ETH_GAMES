export function BrandMark() {
  return (
    <svg
      className="brand-mark"
      viewBox="0 0 40 40"
      width="40"
      height="40"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="2.5" y="7.5" width="35" height="25" rx="8" fill="none" stroke="currentColor" strokeWidth="2" />
      <g fill="currentColor">
        <circle cx="10" cy="15" r="2" />
        <circle cx="16" cy="15" r="2" />
        <circle cx="22" cy="15" r="2" />
        <circle cx="28" cy="15" r="2" />
        <circle cx="10" cy="25" r="2" />
        <circle cx="16" cy="25" r="2" />
        <circle cx="22" cy="25" r="2" />
        <circle cx="28" cy="25" r="2" />
      </g>
      <circle cx="31.5" cy="20" r="2.75" className="brand-mark__accent" />
    </svg>
  );
}
