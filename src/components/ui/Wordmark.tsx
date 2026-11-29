import Link from "next/link";

/** Wordmark with a 5x5 pixel bloom mark. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`group inline-flex items-center gap-2 rounded-md ${className}`} aria-label="PixelBloom home">
      <svg viewBox="0 0 5 6" className="h-6 w-auto transition-transform duration-300 group-hover:-rotate-6" shapeRendering="crispEdges" aria-hidden="true">
        <path d="M1 0h1v1h-1zM3 0h1v1h-1zM0 1h5v1h-5zM1 2h3v1h-3z" fill="#d6336c" />
        <path d="M2 1h1v1h-1z" fill="#f0b43c" />
        <path d="M2 3h1v3h-1z" fill="#5d9a55" />
        <path d="M3 4h1v1h-1z" fill="#5d9a55" />
      </svg>
      <span className="font-display text-lg font-bold tracking-[-0.03em]">PixelBloom</span>
    </Link>
  );
}
