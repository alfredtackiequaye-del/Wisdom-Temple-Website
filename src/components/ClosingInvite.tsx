import React from "react";
import { m } from "motion/react";
import { ArrowRight, Play } from "lucide-react";
import { PageId } from "../types";
import { reveal } from "../utils/motion";
import { useSiteContent } from "../utils/contentManager";
import { Colonnade } from "./Colonnade";

/**
 * The doorway that closes every content page: the colonnade, the invitation,
 * and when we meet. It sits on gold, so the pillars read in evergreen like the logo.
 */
export const ClosingInvite: React.FC<{
  onNavigate: (page: PageId) => void;
  /** Evergreen when the page already ends on a gold band, so gold never stacks. */
  tone?: "gold" | "evergreen";
}> = ({ onNavigate, tone = "gold" }) => {
  const { content } = useSiteContent();
  return (
    <m.section
      {...reveal()}
      aria-labelledby="closing-invite-title"
      className={`${tone === "gold" ? "surface-gold" : "bg-forest-950 text-white"} relative mt-20 sm:mt-24 mb-4 overflow-hidden rounded-[2rem] px-6 py-14 sm:px-12 sm:py-16 text-center`}
    >
      <Colonnade size="sm" />
      <p className="mt-9 eyebrow text-gold-300">There is a seat saved for you</p>
      <h2 id="closing-invite-title" className="mt-4 font-display text-4xl sm:text-6xl leading-[1.02]">
        Come and see <span className="accent-serif text-gold-300">for yourself.</span>
      </h2>
      <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-white/85">
        {content.sundayServiceDay}, {content.sundayServiceTime} · {content.midweekServiceDay}, {content.midweekServiceTime}
        <span className="block">{content.churchLandmark}. Come in person or join us online.</span>
      </p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-4">
        <button onClick={() => onNavigate("new-here")} className="btn-primary">
          Plan your visit
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
        <button onClick={() => onNavigate("watch-listen")} className="text-link text-white">
          <Play className="w-4 h-4 fill-current" aria-hidden="true" />
          Watch online
        </button>
      </div>
    </m.section>
  );
};
