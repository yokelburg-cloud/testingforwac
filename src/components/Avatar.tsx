export function Avatar({ src, name, className = "h-12 w-12 text-2xl" }: { src: string | null; name: string; className?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className={`shrink-0 rounded-full object-cover ${className}`} />
  ) : (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full bg-curtain font-display leading-none ${className}`}>
      {(name[0] ?? "?").toUpperCase()}
    </span>
  );
}
