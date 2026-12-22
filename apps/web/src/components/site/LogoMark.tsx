/** A stay on a timeline, cut by the playhead. */
export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="2" y="9" width="11" height="6" rx="1.5" fill="currentColor" />
      <rect x="17" y="9" width="5" height="6" rx="1.5" fill="currentColor" opacity="0.35" />
      <rect x="14" y="3" width="2" height="18" rx="1" fill="var(--amber)" />
    </svg>
  );
}
