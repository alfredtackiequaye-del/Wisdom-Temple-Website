import React from "react";
import { m, useReducedMotion } from "motion/react";

/*
 * The seven pillars of Proverbs 9:1, drawn from the church logo. Used as the
 * site's one ornament: the large colonnade on the homepage and closing
 * invitations, and a small mark beside page labels and in the footer.
 */

export const EASE_DOOR = [0.76, 0, 0.24, 1] as const;

/** Lintel, seven pillars with capitals and bases, and a stepped floor. Colour follows `currentColor`-free gold tokens. */
export const Colonnade: React.FC<{ size?: "lg" | "sm"; className?: string }> = ({ size = "lg", className = "" }) => {
  const reduce = useReducedMotion();
  const lg = size === "lg";
  const view = { once: true, margin: "-60px" } as const;
  return (
    <div aria-hidden="true" className={`mx-auto w-full ${lg ? "max-w-[34rem]" : "max-w-[15rem]"} ${className}`}>
      <m.div
        initial={reduce ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={view}
        transition={{ duration: 0.8, delay: 0.9, ease: EASE_DOOR }}
        className={`${lg ? "h-2.5" : "h-1.5"} rounded-sm bg-gold-500`}
      />
      <div className={`${lg ? "mt-1.5 h-28 sm:h-36" : "mt-1 h-14"} flex justify-between px-[4%]`}>
        {Array.from({ length: 7 }, (_, i) => (
          <m.span
            key={i}
            initial={reduce ? false : { scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={view}
            transition={{ duration: 0.9, delay: 0.1 + Math.abs(i - 3) * 0.09, ease: EASE_DOOR }}
            className="relative flex w-[6%] origin-bottom flex-col items-center"
          >
            <span className={`${lg ? "h-1.5" : "h-1"} w-[170%] rounded-[2px] bg-gold-500`} />
            <span className="w-full flex-1 bg-gradient-to-b from-gold-400 to-gold-600" />
            <span className={`${lg ? "h-1.5" : "h-1"} w-[150%] rounded-[2px] bg-gold-600`} />
          </m.span>
        ))}
      </div>
      <div className={`${lg ? "mt-1.5 h-2" : "mt-1 h-1"} rounded-sm bg-gold-600`} />
      <div className={`mx-[-3%] ${lg ? "mt-1 h-2" : "mt-0.5 h-1"} rounded-sm bg-gold-700`} />
    </div>
  );
};

/** A small seven-pillar mark that sits beside a label, like a stamp. */
export const PillarMark: React.FC<{ className?: string }> = ({ className = "" }) => (
  <svg viewBox="0 0 22 16" aria-hidden="true" className={`inline-block h-[0.95em] w-auto shrink-0 ${className}`} fill="currentColor">
    <rect x="0" y="0" width="22" height="2" rx="0.6" />
    {Array.from({ length: 7 }, (_, i) => (
      <rect key={i} x={1.4 + i * 2.95} y="3.2" width="1.6" height="9.2" rx="0.4" />
    ))}
    <rect x="0" y="13.6" width="22" height="2.4" rx="0.6" />
  </svg>
);

/** Six gold hairlines that trace down an inner page's photo, then fade: a quiet echo of the homepage opening. */
export const PillarSweep: React.FC = () => {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
      {Array.from({ length: 6 }, (_, i) => (
        <m.span
          key={i}
          className="absolute top-0 bottom-0 w-px origin-top bg-gradient-to-b from-gold-300/0 via-gold-300/70 to-gold-300/0"
          style={{ left: `${((i + 1) / 7) * 100}%` }}
          initial={{ scaleY: 0, opacity: 0 }}
          animate={{ scaleY: [0, 1, 1], opacity: [0, 0.9, 0] }}
          transition={{ duration: 1.8, times: [0, 0.5, 1], delay: 0.1 + Math.abs(i - 2.5) * 0.08, ease: "easeOut" }}
        />
      ))}
    </div>
  );
};

/** A verse set like an inscription over a doorway. */
export const Inscription: React.FC<{ verse: string; reference: string; tone?: "light" | "dark"; className?: string }> = ({
  verse,
  reference,
  tone = "light",
  className = "",
}) => (
  <figure className={className}>
    <blockquote
      className={`font-display italic text-lg sm:text-xl leading-snug ${tone === "light" ? "text-white/90 text-shadow-hero" : "text-forest-950"}`}
    >
      “{verse}”
    </blockquote>
    <figcaption className={`mt-3 flex items-center gap-2 eyebrow ${tone === "light" ? "text-gold-300" : "text-gold-700"}`}>
      <PillarMark />
      {reference}
    </figcaption>
  </figure>
);
