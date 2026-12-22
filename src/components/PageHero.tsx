import React from "react";
import { m, useReducedMotion } from "motion/react";
import { EASE_OUT } from "../utils/motion";

interface PageHeroProps {
  image: string;
  /** CSS object-position for the photo, e.g. "center 30%". */
  imagePosition?: string;
  eyebrow: string;
  title: React.ReactNode;
  text?: React.ReactNode;
  /** Extra content under the text (badges, buttons). */
  children?: React.ReactNode;
}

/** "Contact Us" -> "Contact <em>Us</em>": the last word takes the serif accent. */
const AccentLast: React.FC<{ text: string }> = ({ text: raw }) => {
  // Staff-entered titles are sometimes in capitals ("About ICGC WISDOM TEMPLE"):
  // set capitalised words in Title Case, keeping short acronyms such as ICGC.
  const text = raw.replace(/\b[A-Z]{5,}\b/g, (w) => w[0] + w.slice(1).toLowerCase());
  const i = text.trim().lastIndexOf(" ");
  if (i === -1) return <span className="accent-serif text-gold-300">{text}</span>;
  return (
    <>
      {text.slice(0, i)} <span className="accent-serif text-gold-300">{text.slice(i + 1)}</span>
    </>
  );
};

/**
 * The shared page header: a full-bleed photo under an ink fade, a small eyebrow,
 * and a heavy left-aligned headline anchored to the bottom, ruled off from the
 * intro text. Every inner page opens the same way.
 */
export const PageHero: React.FC<PageHeroProps> = ({
  image,
  imagePosition = "center 30%",
  eyebrow,
  title,
  text,
  children,
}) => {
  const reduce = useReducedMotion();
  const rise = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.85, ease: EASE_OUT, delay },
  });

  return (
    <section className="relative isolate overflow-hidden bg-forest-950 text-white min-h-[58vh] flex flex-col justify-end pt-28 pb-12 sm:pb-16">
      <div className="absolute inset-0 -z-10">
        <img
          src={image}
          alt=""
          decoding="async"
          style={{ objectPosition: imagePosition }}
          className="w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-forest-950/60 via-forest-950/40 to-forest-950" />
        <div className="absolute inset-0 bg-gradient-to-r from-forest-950/75 to-transparent" />
      </div>

      <div className="w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <m.p {...rise(0)} className="eyebrow text-gold-300 text-shadow-hero">
          {eyebrow}
        </m.p>
        <m.h1
          {...rise(0.08)}
          className="mt-4 max-w-5xl font-display text-5xl sm:text-7xl lg:text-8xl leading-[0.95] text-white text-shadow-title"
        >
          {typeof title === "string" ? <AccentLast text={title} /> : title}
        </m.h1>
        {(text || children) && (
          <m.div
            {...rise(0.2)}
            className="mt-8 pt-6 border-t border-white/20 grid gap-5 lg:grid-cols-12 lg:items-end"
          >
            {text && (
              <p className="lg:col-span-7 text-lg font-medium text-white leading-relaxed text-shadow-hero">{text}</p>
            )}
            {children && <div className="lg:col-span-5 lg:justify-self-end">{children}</div>}
          </m.div>
        )}
      </div>
    </section>
  );
};
