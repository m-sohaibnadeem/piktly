/** The bird. Its eye is the point that everything starts with. */
export function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <span className="mark" style={{ width: size, height: size }}>
      <svg viewBox="3 1.5 64 64" aria-hidden="true">
        <path fill="#ffc247" d="M47.6 15.2 60.4 20.3a1.5 1.5 0 0 1 .1 2.75L49.2 29.6Z" />
        <path fill="#fff" d="M12 25a19 19 0 1 1 19 19h-1.5L24 38 13 30h-1Z" />
        <path fill="#a9e6c0" d="M12 28h2a16 16 0 0 1 16 16 17 17 0 0 1-17 17 1 1 0 0 1-1-1Z" />
        <circle className="mark-eye" cx="37" cy="21" r="3.8" fill="#15803d" />
      </svg>
    </span>
  );
}
