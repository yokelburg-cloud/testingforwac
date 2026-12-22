import { stillSrc } from "@/lib/types";

/** The room every pick is shown in: curtains, a lit screen, seats in front. */
export function Auditorium({
  still,
  loading = false,
  curtain = false,
  children,
  className = "",
}: {
  /** TMDB path of the picture on the screen. Without one, the screen is lit but blank. */
  still?: string | null;
  loading?: boolean;
  /** Part the curtains on the first page view of a visit. */
  curtain?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`house ${className}`}>
      <div className="valance" aria-hidden />
      <div className="drape" aria-hidden />
      <div className="drape drape-right" aria-hidden />
      {curtain && (
        <>
          <div className="tab-curtain" aria-hidden />
          <div className="tab-curtain tab-curtain-right" aria-hidden />
        </>
      )}
      <div className={`still ${loading ? "skeleton" : still ? "" : "still-blank"}`} aria-hidden>
        {still && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={still}
            data-hero-image
            src={stillSrc(still)}
            srcSet={`${stillSrc(still, "w780")} 780w, ${stillSrc(still)} 1280w`}
            sizes="(min-width: 768px) 90vw, 60vw"
            alt=""
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover object-[50%_25%]"
          />
        )}
      </div>
      <div className="relative z-[5] mx-auto -mt-[clamp(4.5rem,13vw,10rem)] max-w-page px-9 pb-[calc(var(--seats)+1.5rem)] sm:px-12 md:px-[calc(var(--drape)+1rem)]">
        {children}
      </div>
      <div className="seats" aria-hidden />
    </section>
  );
}
