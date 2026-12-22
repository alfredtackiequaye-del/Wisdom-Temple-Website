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
  if (i === -1) return <span className="accent-serif text-forest-800">{text}</span>;
  return (
    <>
      {text.slice(0, i)} <span className="accent-serif text-forest-800">{text.slice(i + 1)}</span>
    </>
  );
};

/**
 * The shared page header: evergreen type on the signature gold, with the
 * page's photograph framed beside it. Every inner page opens the same way.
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
    <section className="surface-gold relative isolate overflow-hidden pt-28 sm:pt-32 pb-14 sm:pb-20">
      <div className="w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-end">
        <div className="lg:col-span-7">
          <m.p {...rise(0)} className="eyebrow text-forest-900">
            {eyebrow}
          </m.p>
          <m.h1
            {...rise(0.08)}
            className="mt-4 font-display text-5xl sm:text-7xl lg:text-[5.25rem] leading-[0.95] text-forest-950"
          >
            {typeof title === "string" ? <AccentLast text={title} /> : title}
          </m.h1>
          {(text || children) && (
            <m.div {...rise(0.2)} className="mt-8 pt-6 border-t border-forest-950/20 space-y-6">
              {text && <p className="max-w-2xl text-lg text-forest-950/85 leading-relaxed">{text}</p>}
              {children && <div>{children}</div>}
            </m.div>
          )}
        </div>

        {/* The photograph, framed on the gold. */}
        <m.div {...rise(0.15)} className="lg:col-span-5">
          <div className="relative aspect-[16/10] lg:aspect-[4/5] overflow-hidden rounded-[2rem] bg-forest-950 shadow-[0_30px_60px_-20px_rgba(8,43,36,0.45)]">
            <img
              src={image}
              alt=""
              decoding="async"
              style={{ objectPosition: imagePosition }}
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
        </m.div>
      </div>
    </section>
  );
};
