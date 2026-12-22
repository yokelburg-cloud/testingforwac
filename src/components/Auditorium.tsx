import { EARLY_STILL, STILL_CLASS, STILL_SIZES } from "@/lib/hero";
import { stillSrc } from "@/lib/types";

let parted = 0;
/** Carry the curtains' progress over when the loading screen hands over, so they never close again. */
function keepParting(el: HTMLDivElement | null) {
  if (!el) return;
  const now = el.getAnimations?.()[0];
  if (now && parted) now.currentTime = parted;
  return () => {
    parted = Number(el.getAnimations?.()[0]?.currentTime ?? 0) || parted;
  };
}

/** The room every pick is shown in: curtains, a lit screen, seats in front. */
export function Auditorium({
  still,
  loading = false,
  curtain = false,
  early = false,
  children,
  className = "",
}: {
  /** TMDB path of the picture on the screen. Without one, the screen is lit but blank. */
  still?: string | null;
  loading?: boolean;
  /** Part the curtains on the first page view of a visit. */
  curtain?: boolean;
  /** Leave the screen for the first-paint script to fill. See lib/hero.ts. */
  early?: boolean;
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
          <div ref={keepParting} className="tab-curtain" aria-hidden />
          <div ref={keepParting} className="tab-curtain tab-curtain-right" aria-hidden />
        </>
      )}
      {early ? (
        <div id={EARLY_STILL} className="still skeleton" aria-hidden suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "" }} />
      ) : (
        <div className={`still ${loading ? "skeleton" : still ? "" : "still-blank"}`} aria-hidden>
          {still && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={still}
              data-hero-image
              src={stillSrc(still)}
              srcSet={`${stillSrc(still, "w780")} 780w, ${stillSrc(still)} 1280w`}
              sizes={STILL_SIZES}
              alt=""
              fetchPriority="high"
              decoding="sync"
              className={STILL_CLASS}
            />
          )}
        </div>
      )}
      <div className="relative z-[5] mx-auto -mt-[clamp(4.5rem,13vw,10rem)] max-w-page px-9 pb-[calc(var(--seats)+1.5rem)] sm:px-12 md:px-[max(1.5rem,calc(var(--drape)+1rem-max(0px,(100%-77.5rem)/2)))]">
        {children}
      </div>
      <div className="seats" aria-hidden />
    </section>
  );
}
