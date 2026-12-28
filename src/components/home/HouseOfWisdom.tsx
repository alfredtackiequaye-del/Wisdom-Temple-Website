import React, { useState } from "react";
import { m, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpRight, Navigation } from "lucide-react";
import { PageId } from "../../types";
import { reveal } from "../../utils/motion";

/*
 * "House of Wisdom": the homepage's signature system.
 * Proverbs 9:1, "Wisdom hath builded her house, she hath hewn out her seven
 * pillars", is the idea behind the church's name and the pillars in its logo.
 * The seven pillars open the hero, stand above the scripture, and nowhere else.
 */

const EASE_DOOR = [0.76, 0, 0.24, 1] as const;

/** Seven evergreen pillars that lift away from the centre to reveal the hero photo. */
const REVEAL_KEY = "wt_pillars_seen";

/** True until the homepage has been shown once in this visit. */
export const pillarRevealPending = (): boolean => {
  try {
    return !sessionStorage.getItem(REVEAL_KEY);
  } catch {
    return true;
  }
};

/** Record that the reveal has played, so later homepage views skip it. */
export const markPillarRevealSeen = (): void => {
  try {
    sessionStorage.setItem(REVEAL_KEY, "1");
  } catch {
    /* storage unavailable */
  }
};

export const PillarReveal: React.FC<{ play: boolean }> = ({ play }) => {
  const reduce = useReducedMotion();
  if (reduce || !play) return null;
  return (
    <div aria-hidden="true" className="absolute inset-0 z-[5] grid grid-cols-7 pointer-events-none">
      {Array.from({ length: 7 }, (_, i) => (
        <m.span
          key={i}
          className="relative block bg-forest-950 origin-top"
          initial={{ scaleY: 1 }}
          animate={{ scaleY: 0 }}
          transition={{ duration: 1, delay: 0.2 + Math.abs(i - 3) * 0.1, ease: EASE_DOOR }}
        >
          {i < 6 && <span className="absolute right-0 inset-y-0 w-px bg-gold-400/40" />}
        </m.span>
      ))}
    </div>
  );
};

/** The colonnade: lintel, seven pillars and a stepped base, drawn from the logo. */
const Colonnade: React.FC = () => {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-[34rem]">
      <m.div
        initial={reduce ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.8, delay: 0.9, ease: EASE_DOOR }}
        className="h-2.5 rounded-sm bg-gold-500"
      />
      <div className="mt-1.5 flex h-28 sm:h-36 justify-between px-[4%]">
        {Array.from({ length: 7 }, (_, i) => (
          <m.span
            key={i}
            initial={reduce ? false : { scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.9, delay: 0.1 + Math.abs(i - 3) * 0.09, ease: EASE_DOOR }}
            className="relative flex w-[6%] origin-bottom flex-col items-center"
          >
            <span className="h-1.5 w-[170%] rounded-[2px] bg-gold-500" />
            <span className="w-full flex-1 bg-gradient-to-b from-gold-400 to-gold-600" />
            <span className="h-1.5 w-[150%] rounded-[2px] bg-gold-600" />
          </m.span>
        ))}
      </div>
      <div className="mt-1.5 h-2 rounded-sm bg-gold-600" />
      <div className="mx-[-3%] mt-1 h-2 rounded-sm bg-gold-700" />
    </div>
  );
};

const PURPOSE = [
  {
    title: "Raising leaders",
    text: "Equipping men and women to lead with character in the church, the home and the marketplace.",
  },
  {
    title: "Shaping vision",
    text: "Teaching that brings God's purpose into focus for every season of life.",
  },
  {
    title: "Influencing society",
    text: "Faith that shows up in Tabora, Accra and beyond, through service and outreach.",
  },
];

/** Proverbs 9:1 as a monument, then the church's three-part calling. */
export const WisdomMonument: React.FC = () => (
  <section className="relative overflow-hidden bg-mist-50 py-24 sm:py-32" aria-labelledby="monument-title">
    <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
      <Colonnade />
      <m.figure {...reveal(0.15)} className="mt-14 sm:mt-16 max-w-5xl mx-auto text-center">
        <blockquote>
          <p
            id="monument-title"
            className="font-display text-[2.4rem] leading-[1.06] sm:text-6xl lg:text-[4.6rem] text-forest-950"
          >
            Wisdom hath builded her house, she hath hewn out her{" "}
            <span className="accent-serif text-gold-600">seven pillars.</span>
          </p>
        </blockquote>
        <figcaption className="mt-7 eyebrow text-gold-700">Proverbs 9:1</figcaption>
      </m.figure>

      <div className="mt-20 sm:mt-24 grid grid-cols-1 md:grid-cols-3 border-y border-forest-950/12">
        {PURPOSE.map((item, i) => (
          <m.div
            {...reveal(0.08 * i)}
            key={item.title}
            className="py-9 md:py-11 md:px-9 border-t first:border-t-0 md:border-t-0 md:border-l md:first:border-l-0 border-forest-950/12"
          >
            <h3 className="font-display text-3xl sm:text-[2.1rem] text-forest-950">{item.title}</h3>
            <p className="mt-3 text-[1.05rem] leading-relaxed text-slate-600">{item.text}</p>
          </m.div>
        ))}
      </div>
    </div>
  </section>
);

type SundayStop = { time: string; meridiem: string; prefix?: string; title: string; text: string; image: string; alt: string };

/** A first Sunday, hour by hour: the real order of the morning. */
export const SundayTimeline: React.FC<{
  title: string;
  intro: string;
  directionsHref: string;
  onNavigate: (page: PageId) => void;
}> = ({ title, intro, directionsHref, onNavigate }) => {
  const reduce = useReducedMotion();
  const stops: SundayStop[] = [
    {
      time: "7:15",
      meridiem: "AM",
      title: "Doors open",
      text: "Arrive early and meet our welcome team. Ushers will guide you to a seat.",
      image: "/assets/photos/choir-white-gold-mobile.webp",
      alt: "The Wisdom Temple choir ready to lead worship",
    },
    {
      time: "8:00",
      meridiem: "AM",
      title: "Service begins",
      text: "Praise, worship and the Word. We start on time and finish in about two hours.",
      image: "/assets/photos/auditorium-hall-mobile.webp",
      alt: "The congregation gathered in the Wisdom Temple auditorium",
    },
    {
      time: "10:00",
      meridiem: "AM",
      prefix: "About",
      title: "Stay and connect",
      text: "Refreshments, a welcome gift and a conversation with the pastoral team.",
      image: "/assets/photos/christmas-youth-choir-mobile.webp",
      alt: "The Wisdom Temple family singing together",
    },
  ];

  return (
    <section className="py-24 sm:py-32 bg-mist-100" id="first-sunday" aria-labelledby="first-sunday-title">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7">
            <m.p {...reveal()} className="eyebrow text-gold-700">Your first Sunday</m.p>
            <m.h2
              {...reveal(0.05)}
              id="first-sunday-title"
              className="mt-4 font-display text-5xl sm:text-6xl lg:text-7xl leading-[0.98] text-forest-950"
            >
              {title}
            </m.h2>
          </div>
          <m.div {...reveal(0.1)} className="lg:col-span-5">
            <p className="text-lg leading-relaxed text-slate-600">{intro}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
              <button onClick={() => onNavigate("new-here")} className="btn-dark">
                Plan your visit
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <a href={directionsHref} target="_blank" rel="noopener noreferrer" className="text-link text-forest-950">
                <Navigation className="w-4 h-4" aria-hidden="true" />
                Get directions
              </a>
            </div>
          </m.div>
        </div>

        {/* The rail: one line that draws across the morning. */}
        <div className="relative mt-16 sm:mt-20">
          <m.span
            aria-hidden="true"
            initial={reduce ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 1.4, ease: EASE_DOOR }}
            className="hidden md:block absolute left-0 right-0 top-[0.55rem] h-px origin-left bg-gold-600/60"
          />
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8 lg:gap-12">
            {stops.map((stop, i) => (
              <m.li {...reveal(0.12 * i)} key={stop.title} className="relative">
                <span aria-hidden="true" className="hidden md:block relative z-10 w-[1.1rem] h-[1.1rem] rounded-full bg-mist-100 border-[3px] border-gold-600" />
                <p className="md:mt-8 flex items-baseline gap-2 text-forest-950">
                  {stop.prefix && <span className="eyebrow text-gold-700 mr-1">{stop.prefix}</span>}
                  <span className="font-display text-6xl sm:text-7xl leading-none tabular-nums">{stop.time}</span>
                  <span className="eyebrow text-gold-700">{stop.meridiem}</span>
                </p>
                <h3 className="mt-4 font-display text-2xl sm:text-[1.75rem] text-forest-950">{stop.title}</h3>
                <p className="mt-2 text-slate-600 leading-relaxed">{stop.text}</p>
                <div className="mt-6 aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-mist-200">
                  <img src={stop.image} alt={stop.alt} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                </div>
              </m.li>
            ))}
          </ol>
        </div>

        <m.p {...reveal()} className="mt-14 pt-7 border-t border-forest-950/12 text-slate-600">
          <span className="font-semibold text-forest-950">Bringing children?</span> Kingdom Kids runs a safe Bible
          class for ages 1 to 12 during the service. <span className="font-semibold text-forest-950">What to wear?</span>{" "}
          Come as you are; traditional attire and smart casual are both welcome.
        </m.p>
      </div>
    </section>
  );
};

type Room = { label: string; title: string; text: string; image: string; page: PageId };

/** The rooms of the house: an index of next steps, each with its own photograph. */
export const RoomsIndex: React.FC<{
  title: string;
  subtitle: string;
  prayerTime: string;
  prayerTitle: string;
  onNavigate: (page: PageId) => void;
}> = ({ title, subtitle, prayerTime, prayerTitle, onNavigate }) => {
  const rooms: Room[] = [
    {
      label: "Ministries",
      title: "Find your people",
      text: "Men, women, youth, children and service teams: there is a place for your gifts.",
      image: "/assets/photos/youth-dance-ministry-mobile.webp",
      page: "ministries",
    },
    {
      label: "Grow",
      title: "Grow in the Word",
      text: "Discipleship classes, daily devotion and Foundation School.",
      image: "/assets/photos/auditorium-congregation-mobile.webp",
      page: "grow",
    },
    {
      label: prayerTime,
      title: prayerTitle,
      text: "Midweek prayer at The Secret Place, and a team ready to pray with you any day.",
      image: "/assets/photos/pastor-preaching-centre-mobile.webp",
      page: "prayer",
    },
    {
      label: "Events",
      title: "Gather with us",
      text: "Services, conferences and family gatherings through the year.",
      image: "/assets/photos/christmas-youth-choir-mobile.webp",
      page: "events",
    },
    {
      label: "Generosity",
      title: "Give online",
      text: "Tithes, offerings and pledges by Mobile Money or bank transfer.",
      image: "/assets/photos/auditorium-hall-mobile.webp",
      page: "give",
    },
  ];
  const [active, setActive] = useState(0);

  return (
    <section className="py-24 sm:py-32 bg-mist-50" id="next-steps" aria-labelledby="rooms-title">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <div className="max-w-3xl">
          <m.p {...reveal()} className="eyebrow text-gold-700">Find your place</m.p>
          <m.h2 {...reveal(0.05)} id="rooms-title" className="mt-4 font-display text-5xl sm:text-6xl text-forest-950">
            {title}
          </m.h2>
          <m.p {...reveal(0.1)} className="mt-5 text-lg text-slate-600 leading-relaxed">{subtitle}</m.p>
        </div>

        <div className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          <ul className="lg:col-span-7 border-b border-forest-950/12">
            {rooms.map((room, i) => {
              const on = active === i;
              return (
                <li key={room.title} className="border-t border-forest-950/12">
                  <button
                    onClick={() => onNavigate(room.page)}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    className="group w-full text-left py-6 sm:py-7 grid grid-cols-[4.5rem_1fr_auto] sm:grid-cols-[9rem_1fr_auto] items-center gap-4 sm:gap-6 cursor-pointer"
                  >
                    <span className="block sm:hidden w-[4.5rem] h-[4.5rem] overflow-hidden rounded-xl bg-mist-200">
                      <img src={room.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                    </span>
                    <span className={`hidden sm:block eyebrow transition-colors ${on ? "text-gold-700" : "text-slate-500"}`}>
                      {room.label}
                    </span>
                    <span>
                      <span
                        className={`block font-display text-[1.75rem] sm:text-[2.6rem] leading-[1.05] transition-colors ${
                          on ? "text-forest-950" : "text-forest-950 lg:text-forest-950/60"
                        } group-hover:text-forest-950`}
                      >
                        {room.title}
                      </span>
                      <span className="mt-2 block text-slate-600 leading-relaxed">{room.text}</span>
                    </span>
                    <span
                      className={`grid place-items-center w-11 h-11 rounded-full border transition-all duration-300 ${
                        on
                          ? "bg-forest-950 border-forest-950 text-gold-300"
                          : "border-forest-950/20 text-forest-950"
                      } group-hover:translate-x-1`}
                    >
                      <ArrowUpRight className="w-5 h-5" aria-hidden="true" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {/* The photograph for whichever room is in view (desktop). */}
          <div className="hidden lg:block lg:col-span-5">
            <div className="sticky top-28 aspect-[4/5] overflow-hidden rounded-[2rem] bg-forest-950 shadow-lift">
              {rooms.map((room, i) => (
                <img
                  key={room.image}
                  src={room.image}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-700 ease-out ${
                    active === i ? "opacity-100 scale-100" : "opacity-0 scale-[1.04]"
                  }`}
                />
              ))}
              <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-forest-950/85 to-transparent" />
              <span className="absolute left-7 right-7 bottom-7 on-photo">
                <span className="eyebrow text-gold-300">{rooms[active].label}</span>
                <span className="mt-2 block font-display text-3xl text-white">{rooms[active].title}</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
