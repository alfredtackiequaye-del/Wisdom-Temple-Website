import React, { useState, useRef, useEffect } from "react";
import { m, useReducedMotion, useScroll, useTransform } from "motion/react";
import { getEventStatus } from "../utils/eventStatus";
import { mobileSrcSet } from "../utils/optimizedImage";
import { PageId, Sermon, ChurchEvent, Testimony } from "../types";
import { PastorsCorner } from "../components/PastorsCorner";
import { useBanners } from "../utils/bannerManager";
import { useSiteContent } from "../utils/contentManager";
import { EASE_OUT, reveal, staggerContainer, staggerItem } from "../utils/motion";
import {
  Play,
  Headphones,
  MapPin,
  Clock,
  Flame,
  Baby,
  Users,
  HeartHandshake,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Quote,
  Youtube,
  Navigation,
} from "lucide-react";
import { PosterImage } from "../components/PosterImage";
import { SectionHeader } from "../components/SectionHeader";

interface HomeViewProps {
  onNavigate: (page: PageId, subTab?: string) => void;
  sermons: Sermon[];
  events: ChurchEvent[];
  testimonies: Testimony[];
  onPlayAudio: (sermon: Sermon) => void;
  onWatchVideo: (sermon: Sermon) => void;
  onRegisterEvent: (event: ChurchEvent) => void;
  onShare: (title: string, desc: string) => void;
}

const directionsUrl = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

/** "October 7-9, 2026" → { day: "7", month: "Oct" }; anything unparseable → null. */
const dateBadge = (date: string): { day: string; month: string } | null => {
  const match = date.match(/([A-Za-z]{3,})\.?\s+(\d{1,2})/) || date.match(/(\d{1,2})\s+([A-Za-z]{3,})/);
  if (!match) return null;
  const [a, b] = [match[1], match[2]];
  const isDayFirst = /^\d/.test(a);
  return { day: isDayFirst ? a : b, month: (isDayFirst ? b : a).slice(0, 3) };
};

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  sermons,
  events,
  testimonies,
  onPlayAudio,
  onWatchVideo,
  onRegisterEvent,
}) => {
  const { getBanner } = useBanners();
  const { content } = useSiteContent();
  const prefersReducedMotion = useReducedMotion();

  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroImageY = useTransform(heroScrollProgress, [0, 1], [0, prefersReducedMotion ? 0 : 110]);
  const heroWords = content.heroHeadline.split(" ");
  // The homepage only advertises what is still ahead, one card per flyer, so a
  // programme that shares one banner does not fill every slot.
  const upcomingEvents = events
    .filter((e) => getEventStatus(e.date, e.time).kind !== "past")
    .filter((e, i, all) => all.findIndex((other) => other.image === e.image) === i);
  const heroSrc = getBanner("hero_banner", "/assets/photos/auditorium-hall.webp");
  // Two views of the auditorium crossfade slowly behind the headline. They are
  // fixed here, because the admin hero banner is the same congregation photo.
  const heroSlides = [
    "/assets/photos/auditorium-hall.webp",
    "/assets/photos/auditorium-congregation.webp",
  ];
  const [heroSlide, setHeroSlide] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion || heroSlides.length < 2) return;
    const timer = window.setInterval(
      () => setHeroSlide((i) => (i + 1) % heroSlides.length),
      7000,
    );
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, heroSlides.length]);

  // Placeholder testimonies (e.g. "[CHURCH MEMBER NAME]") are never shown publicly.
  const publishedTestimonies = testimonies.filter(
    (t) => t.approved && !/^\[.*\]$/.test(t.personName.trim()),
  );

  const latestSermon = sermons[0];
  const moreSermons = sermons.slice(1, 4);
  const [playLatestInline, setPlayLatestInline] = useState(false);

  // Testimony modal state
  const [showTestimonyModal, setShowTestimonyModal] = useState(false);
  const [testimonyName, setTestimonyName] = useState("");
  const [testimonyTitle, setTestimonyTitle] = useState("");
  const [testimonyContent, setTestimonyContent] = useState("");
  const [testimonySuccess, setTestimonySuccess] = useState(false);

  const handleTestimonySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testimonyName.trim() || !testimonyContent.trim()) return;
    setTestimonySuccess(true);
    setTimeout(() => {
      setTestimonySuccess(false);
      setShowTestimonyModal(false);
      setTestimonyName("");
      setTestimonyTitle("");
      setTestimonyContent("");
    }, 2000);
  };

  const services = [
    { label: content.sundayServiceDay, time: content.sundayServiceTime },
    { label: content.midweekServiceDay, time: content.midweekServiceTime },
  ];

  return (
    <div className="text-slate-900">
      {/* ===================================================================== */}
      {/* 1. HERO: one strong photograph, the promise, and the three things a   */}
      {/*    first-time visitor needs (when, where, how to come).                */}
      {/* ===================================================================== */}
      <section
        ref={heroRef}
        className="premium-hero relative min-h-[88svh] flex flex-col justify-end overflow-hidden pt-28 sm:pt-32"
        id="hero-section"
      >
        <m.div className="absolute inset-0 z-0 overflow-hidden" style={{ y: heroImageY }}>
          {content.heroVideoUrl ? (
            <video
              className="w-full h-full object-cover object-center"
              src={content.heroVideoUrl}
              poster={heroSrc}
              autoPlay
              muted
              loop
              playsInline
            />
          ) : (
            heroSlides.map((src, i) => (
              <img
                key={src}
                src={src}
                srcSet={mobileSrcSet(src)}
                sizes="100vw"
                fetchPriority={i === 0 ? "high" : "low"}
                decoding="async"
                alt={i === 0 ? "The congregation gathered in the Wisdom Temple auditorium" : ""}
                aria-hidden={i === 0 ? undefined : true}
                className={`absolute inset-0 w-full h-full object-cover object-center transition-[opacity,transform] ease-out ${
                  i === heroSlide
                    ? "opacity-100 scale-100 duration-[1600ms,8000ms]"
                    : "opacity-0 scale-[1.05] duration-[1600ms,0ms] delay-[0ms,1600ms]"
                }`}
              />
            ))
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-forest-950/40 via-forest-950/25 to-forest-950/95 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-forest-950/85 via-forest-950/35 to-transparent pointer-events-none" />
        </m.div>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
          <m.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE_OUT }}
            className="eyebrow text-gold-300 text-shadow-hero"
          >
            {content.churchLandmark} · Accra, Ghana
          </m.p>
          <h1
            aria-label={content.heroHeadline}
            className="mt-5 max-w-4xl text-[3.3rem] sm:text-7xl lg:text-[6.6rem] leading-[0.92] text-white font-display text-shadow-title"
          >
            <span aria-hidden="true">
              {heroWords.map((word, i) => (
                <m.span
                  key={`${word}-${i}`}
                  initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 36 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.9, delay: prefersReducedMotion ? 0 : 0.15 + i * 0.07, ease: EASE_OUT }}
                  // The word that closes each sentence carries the meaning.
                  className={`inline-block mr-[0.2em] last:mr-0 ${/[.!]$/.test(word) ? "accent-serif text-gold-300 pr-[0.04em]" : ""}`}
                >
                  {word}
                </m.span>
              ))}
            </span>
          </h1>
          <m.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5, ease: EASE_OUT }}
            className="mt-6 max-w-xl text-lg sm:text-xl font-medium text-white leading-relaxed text-shadow-hero"
          >
            {content.heroSubtitle}
          </m.p>
          <m.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.62, ease: EASE_OUT }}
            className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4"
          >
            <button onClick={() => onNavigate("new-here")} className="btn-primary">
              {content.heroButtonPrimary}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              onClick={() => onNavigate("watch-listen")}
              className="group inline-flex items-center gap-3 text-white font-semibold cursor-pointer"
            >
              <span className="w-11 h-11 rounded-full border border-white/40 grid place-items-center transition-colors group-hover:bg-white group-hover:text-forest-950">
                <Play className="w-4 h-4 ml-0.5 fill-current" aria-hidden="true" />
              </span>
              Watch the latest message
            </button>
          </m.div>
        </div>

        {/* Service strip: when and where, answered before anyone scrolls. */}
        <m.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="relative z-10 mt-14 sm:mt-20 border-t border-white/15 bg-forest-950/75 backdrop-blur-md"
        >
          <dl className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-2 lg:grid-cols-4 divide-white/10 lg:divide-x">
            {services.map((s) => (
              <div key={s.label} className="py-5 lg:px-8 lg:first:pl-0">
                <dt className="eyebrow text-white/80">{s.label}</dt>
                <dd className="mt-1 font-display text-2xl sm:text-3xl text-white">{s.time}</dd>
              </div>
            ))}
            <div className="col-span-2 py-5 lg:px-8 border-t border-white/10 lg:border-t-0">
              <dt className="eyebrow text-white/80">Find us</dt>
              <dd className="mt-1 flex items-center justify-between gap-6 pr-16 sm:pr-0 text-lg text-white">
                <span>
                  <span className="lg:hidden">{content.churchLandmark}</span>
                  <span className="hidden lg:inline">{content.churchAddress}</span>
                </span>
                <a
                  href={directionsUrl(content.churchAddress)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 inline-flex items-center gap-2 text-sm font-semibold text-gold-300 hover:text-white transition-colors"
                >
                  <Navigation className="w-4 h-4" aria-hidden="true" />
                  Directions
                </a>
              </dd>
            </div>
          </dl>
        </m.div>
      </section>

      {/* ===================================================================== */}
      {/* 2. WELCOME from the pastors                                            */}
      {/* ===================================================================== */}
      <PastorsCorner onNavigate={onNavigate} />

      {/* ===================================================================== */}
      {/* 3. YOUR FIRST SUNDAY: reassurance, then one clear next step            */}
      {/* ===================================================================== */}
      <section className="py-20 sm:py-28 bg-mist-100" id="first-sunday">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <m.div {...reveal()} className="lg:col-span-6 relative">
            <div className="photo-frame">
              <div className="relative aspect-[4/5] sm:aspect-[5/4] lg:aspect-[4/5] overflow-hidden rounded-[1.75rem]">
                <img
                  src="/assets/photos/choir-white-gold.webp"
                  alt="The Wisdom Temple choir leading worship"
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="absolute -bottom-6 left-6 right-6 sm:left-auto sm:right-8 sm:w-72 bg-white rounded-2xl p-5 shadow-lift">
              <p className="eyebrow text-gold-700">Doors open</p>
              <p className="mt-1 font-display text-2xl text-forest-950">45 minutes early</p>
              <p className="mt-1 text-sm text-slate-600">Our hosts will meet you at the door and help you find a seat.</p>
            </div>
          </m.div>

          <div className="lg:col-span-6 pt-6 lg:pt-0">
            <m.p {...reveal()} className="eyebrow text-gold-700">{content.firstTimeVisitorEyebrow}</m.p>
            <m.h2 {...reveal(0.05)} className="mt-4 font-display text-5xl sm:text-6xl text-forest-950">
              {content.firstTimeVisitorTitle}
            </m.h2>
            <m.p {...reveal(0.1)} className="mt-5 text-lg text-slate-600 leading-relaxed max-w-xl">
              {content.firstTimeVisitorDesc}
            </m.p>

            <m.ul {...staggerContainer(0.08)} className="mt-10 divide-y divide-forest-950/10 border-y border-forest-950/10">
              {[
                { icon: Clock, title: "About two hours", text: `Praise, prayer and the Word. ${content.sundayServiceDay} at ${content.sundayServiceTime}, starting on time.` },
                { icon: Baby, title: "Kingdom Kids", text: "A safe, joyful Bible class for children aged 1 to 12 during the service." },
                { icon: Users, title: "Come as you are", text: "Wear what makes you comfortable. You will be welcomed, not singled out." },
              ].map((item) => (
                <m.li key={item.title} variants={staggerItem} className="flex gap-5 py-5">
                  <span className="mt-0.5 w-11 h-11 shrink-0 rounded-full bg-forest-950 text-gold-300 grid place-items-center">
                    <item.icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-display text-xl text-forest-950">{item.title}</h3>
                    <p className="mt-1 text-slate-600 leading-relaxed">{item.text}</p>
                  </div>
                </m.li>
              ))}
            </m.ul>

            <m.div {...reveal(0.1)} className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
              <button onClick={() => onNavigate("new-here")} className="btn-dark">
                Plan your visit
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <a
                href={directionsUrl(content.churchAddress)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link text-forest-950"
              >
                Get directions
              </a>
            </m.div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 4. LATEST MESSAGE + recent messages                                    */}
      {/* ===================================================================== */}
      {latestSermon && (
        <section className="py-20 sm:py-28 bg-forest-950 text-white" id="latest-message">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
            <SectionHeader
              tone="dark"
              eyebrow="Latest message"
              title="A word for your week"
              action={{ label: "All messages", onClick: () => onNavigate("watch-listen") }}
            />

            <m.div {...reveal(0.1)} className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="on-photo lg:col-span-7 relative rounded-[1.5rem] overflow-hidden aspect-video bg-black shadow-[0_24px_50px_-20px_rgba(8,43,36,0.5)]">
                {playLatestInline && latestSermon.videoEmbedUrl ? (
                  <iframe
                    src={`${latestSermon.videoEmbedUrl}?autoplay=1&rel=0`}
                    title={latestSermon.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                ) : (
                  <button
                    onClick={() => (latestSermon.videoEmbedUrl ? setPlayLatestInline(true) : onWatchVideo(latestSermon))}
                    className="group relative block w-full h-full cursor-pointer"
                    aria-label={`Play ${latestSermon.title}`}
                  >
                    <img
                      src={latestSermon.thumbnail}
                      alt=""
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                    <span className="absolute inset-0 grid place-items-center">
                      <span className="w-20 h-20 rounded-full bg-white/95 text-forest-950 grid place-items-center shadow-2xl transition-transform duration-300 group-hover:scale-105">
                        <Play className="w-8 h-8 ml-1 fill-current" aria-hidden="true" />
                      </span>
                    </span>
                    <span className="absolute bottom-4 right-4 px-2.5 py-1 bg-black/70 rounded-md text-xs text-white">
                      {latestSermon.duration}
                    </span>
                  </button>
                )}
              </div>

              <div className="lg:col-span-5">
                <p className="eyebrow text-gold-300">
                  {latestSermon.category}
                  {latestSermon.series ? ` · ${latestSermon.series}` : ""}
                </p>
                <h3 className="mt-3 font-display text-4xl sm:text-5xl text-white">{latestSermon.title}</h3>
                <p className="mt-3 text-white/70">
                  {latestSermon.speaker} · {latestSermon.date}
                </p>
                <p className="mt-1 text-sm text-gold-300/90">{latestSermon.scripture}</p>
                <p className="mt-5 text-white/80 leading-relaxed line-clamp-4">{latestSermon.summary}</p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => (latestSermon.videoEmbedUrl && !playLatestInline ? setPlayLatestInline(true) : onWatchVideo(latestSermon))}
                    className="btn-primary"
                  >
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    Watch
                  </button>
                  <button onClick={() => onPlayAudio(latestSermon)} className="btn-ghost-light">
                    <Headphones className="w-4 h-4" aria-hidden="true" />
                    Listen
                  </button>
                  {latestSermon.youtubeUrl && (
                    <a
                      href={latestSermon.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost-light"
                    >
                      <Youtube className="w-4 h-4" aria-hidden="true" />
                      YouTube
                    </a>
                  )}
                </div>
              </div>
            </m.div>

            {moreSermons.length > 0 && (
              <m.ul {...staggerContainer(0.08)} className="mt-16 pt-10 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-8">
                {moreSermons.map((s) => (
                  <m.li key={s.id} variants={staggerItem}>
                    <button onClick={() => onWatchVideo(s)} className="group text-left w-full cursor-pointer">
                      <span className="on-photo block relative aspect-video overflow-hidden rounded-2xl bg-black">
                        <img
                          src={s.thumbnail}
                          alt=""
                          loading="lazy"
                          className="w-full h-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-[1.04]"
                        />
                        <span className="absolute bottom-3 left-3 w-10 h-10 rounded-full bg-white/95 text-forest-950 grid place-items-center">
                          <Play className="w-4 h-4 ml-0.5 fill-current" aria-hidden="true" />
                        </span>
                      </span>
                      <span className="mt-4 block eyebrow text-white/55">{s.date}</span>
                      <span className="mt-1 block font-display text-2xl text-white group-hover:text-gold-300 transition-colors">
                        {s.title}
                      </span>
                      <span className="mt-1 block text-sm text-white/60">{s.speaker}</span>
                    </button>
                  </m.li>
                ))}
              </m.ul>
            )}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 5. FIND YOUR PLACE: next steps as a photo grid                         */}
      {/* ===================================================================== */}
      <section className="py-20 sm:py-28" id="next-steps">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
          <SectionHeader
            eyebrow="Find your place"
            title={content.experienceSectionTitle}
            subtitle={content.experienceSectionSubtitle}
          />

          <m.div {...staggerContainer(0.08)} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 lg:grid-rows-2 gap-4 sm:gap-5 lg:h-[640px]">
            {/* Ministries: the largest tile */}
            <m.button
              variants={staggerItem}
              onClick={() => onNavigate("ministries")}
              className="bento-tile group sm:col-span-2 lg:col-span-6 lg:row-span-2 min-h-[380px]"
            >
              <img src="/assets/photos/youth-dance-ministry-mobile.webp" alt="" loading="lazy" className="bento-img" />
              <span className="bento-shade" />
              <span className="bento-body">
                <span className="eyebrow text-gold-300">Ministries</span>
                <span className="mt-2 block font-display text-4xl sm:text-5xl text-white">Find your people</span>
                <span className="mt-3 block max-w-md text-white/80">
                  Men, women, youth, children and service teams: there is a place for your gifts.
                </span>
              </span>
              <ArrowUpRight className="bento-arrow" aria-hidden="true" />
            </m.button>

            {/* Grow */}
            <m.button
              variants={staggerItem}
              onClick={() => onNavigate("grow")}
              className="bento-tile group lg:col-span-3 min-h-[280px]"
            >
              <img src="/assets/photos/auditorium-congregation-mobile.webp" alt="" loading="lazy" className="bento-img" />
              <span className="bento-shade" />
              <span className="bento-body">
                <span className="eyebrow text-gold-300">Grow</span>
                <span className="mt-2 block font-display text-3xl text-white">Grow in the Word</span>
              </span>
              <ArrowUpRight className="bento-arrow" aria-hidden="true" />
            </m.button>

            {/* Prayer: solid evergreen tile */}
            <m.button
              variants={staggerItem}
              onClick={() => onNavigate("prayer")}
              className="bento-tile group lg:col-span-3 min-h-[230px] sm:min-h-[280px] bg-forest-900"
            >
              <span className="bento-body">
                <Flame className="w-8 h-8 text-gold-300" aria-hidden="true" />
                <span className="mt-auto pt-8 eyebrow text-gold-300">
                  {content.midweekServiceDay} · {content.midweekServiceTime}
                </span>
                <span className="mt-2 block font-display text-3xl text-white">{content.experienceMod3Title}</span>
                <span className="mt-2 block text-sm text-white/70">Ask us to pray with you, any day.</span>
              </span>
              <ArrowUpRight className="bento-arrow" aria-hidden="true" />
            </m.button>

            {/* Events */}
            <m.button
              variants={staggerItem}
              onClick={() => onNavigate("events")}
              className="bento-tile group lg:col-span-3 min-h-[280px]"
            >
              <img src="/assets/photos/christmas-youth-choir-mobile.webp" alt="" loading="lazy" className="bento-img" />
              <span className="bento-shade" />
              <span className="bento-body">
                <span className="eyebrow text-gold-300">Events</span>
                <span className="mt-2 block font-display text-3xl text-white">Gather with us</span>
              </span>
              <ArrowUpRight className="bento-arrow" aria-hidden="true" />
            </m.button>

            {/* Give: solid accent tile */}
            <m.button
              variants={staggerItem}
              onClick={() => onNavigate("give")}
              className="bento-tile group lg:col-span-3 min-h-[230px] sm:min-h-[280px] bg-gold-400"
            >
              <span className="bento-body">
                <HeartHandshake className="w-8 h-8 text-forest-950" aria-hidden="true" />
                <span className="mt-auto pt-8 eyebrow text-forest-950/70">Generosity</span>
                <span className="mt-2 block font-display text-3xl text-forest-950">Give online</span>
                <span className="mt-2 block text-sm text-forest-950/75">Tithes, offerings and pledges by MoMo or bank.</span>
              </span>
              <ArrowUpRight className="bento-arrow !text-forest-950" aria-hidden="true" />
            </m.button>
          </m.div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 6. UPCOMING EVENTS                                                     */}
      {/* ===================================================================== */}
      {upcomingEvents.length > 0 && (
        <section className="pb-20 sm:pb-28" id="upcoming-events">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
            <SectionHeader
              eyebrow="What's on"
              title="Upcoming events"
              action={{ label: "All events", onClick: () => onNavigate("events") }}
            />

            <m.ul {...staggerContainer(0.08)} className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {upcomingEvents.slice(0, 3).map((event) => {
                const badge = dateBadge(event.date);
                return (
                  <m.li key={event.id} variants={staggerItem}>
                    <button
                      onClick={() => onRegisterEvent(event)}
                      className="group w-full h-full text-left flex flex-col bg-white rounded-[1.5rem] overflow-hidden ring-1 ring-forest-950/8 transition-shadow hover:shadow-lift cursor-pointer"
                    >
                      <span className="relative block aspect-[16/10] overflow-hidden bg-mist-200">
                        <PosterImage src={getBanner("event_" + event.id, event.image)} alt={event.name} />
                        {badge && (
                          <span className="absolute top-4 left-4 w-16 rounded-xl bg-white text-center py-2 shadow-md">
                            <span className="block font-display text-2xl leading-none text-forest-950">{badge.day}</span>
                            <span className="mt-1 block eyebrow text-[0.65rem] text-gold-700">{badge.month}</span>
                          </span>
                        )}
                      </span>
                      <span className="flex-1 flex flex-col p-6">
                        <span className="eyebrow text-gold-700">{event.category}</span>
                        <span className="mt-2 font-display text-2xl text-forest-950">{event.name}</span>
                        <span className="mt-2 text-slate-600 line-clamp-2">{event.shortDescription}</span>
                        <span className="mt-auto pt-5 flex items-center gap-2 text-sm text-slate-500">
                          <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {event.date} · {event.venue}
                          </span>
                        </span>
                      </span>
                    </button>
                  </m.li>
                );
              })}
            </m.ul>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 7. SCRIPTURE BAND: a pause between sections                            */}
      {/* ===================================================================== */}
      <section className="relative py-24 sm:py-32 bg-mist-50 text-forest-950">
        <m.figure {...reveal()} className="max-w-5xl mx-auto px-6 text-center">
          <blockquote className="font-display text-4xl sm:text-6xl lg:text-7xl leading-[1.08]">
            “Happy is the one who finds <span className="accent-serif text-gold-600">wisdom</span>, and the one who gets understanding.”
          </blockquote>
          <figcaption className="mt-8 flex items-center justify-center gap-4 eyebrow text-gold-700"><span className="h-px w-10 bg-gold-500" aria-hidden="true" />Proverbs 3:13<span className="h-px w-10 bg-gold-500" aria-hidden="true" /></figcaption>
        </m.figure>
      </section>

      {/* ===================================================================== */}
      {/* 8. TESTIMONIES                                                         */}
      {/* ===================================================================== */}
      {publishedTestimonies.length > 0 && (
        <section className="py-20 sm:py-28 bg-mist-100" id="testimonies">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
            <SectionHeader
              eyebrow="Stories of faith"
              title="What God is doing"
              action={{ label: "Share your story", onClick: () => setShowTestimonyModal(true) }}
            />
            <m.div
              {...staggerContainer(0.08)}
              className="flex gap-5 overflow-x-auto pb-3 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {publishedTestimonies.map((item) => (
                <m.figure
                  key={item.id}
                  variants={staggerItem}
                  className="min-w-[min(86vw,360px)] sm:min-w-[400px] snap-start bg-white rounded-[1.5rem] p-8 flex flex-col justify-between min-h-[300px] ring-1 ring-forest-950/8"
                >
                  <div>
                    <Quote className="w-8 h-8 text-gold-500" aria-hidden="true" />
                    <h3 className="mt-4 font-display text-2xl text-forest-950">{item.title}</h3>
                    <blockquote className="mt-3 text-slate-600 leading-relaxed">“{item.testimony}”</blockquote>
                  </div>
                  <figcaption className="pt-6 mt-6 border-t border-forest-950/10 flex items-end justify-between gap-4">
                    <span>
                      <span className="block text-forest-950 font-semibold">{item.personName}</span>
                      <span className="text-slate-500 text-sm">{item.date}</span>
                    </span>
                    <span className="eyebrow text-gold-700">{item.category}</span>
                  </figcaption>
                </m.figure>
              ))}
            </m.div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 9. VISIT US: the closing invitation                                    */}
      {/* ===================================================================== */}
      <section className="py-20 sm:py-28" id="visit-us">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
          <m.div
            {...reveal()}
            className="surface-gold relative overflow-hidden rounded-[2rem] px-7 py-14 sm:px-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-end"
          >
            <div className="lg:col-span-7">
              <p className="eyebrow text-gold-300">There's a seat saved for you</p>
              <h2 className="mt-4 font-display text-5xl sm:text-6xl lg:text-7xl leading-[0.98]">
                Come and see <span className="accent-serif text-gold-300">for yourself.</span>
              </h2>
              <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
                <button onClick={() => onNavigate("new-here")} className="btn-primary">
                  Plan your visit
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button onClick={() => onNavigate("contact")} className="text-link text-white">
                  Get in touch
                </button>
              </div>
            </div>
            <dl className="lg:col-span-5 grid grid-cols-2 gap-x-8 gap-y-7 lg:border-l lg:border-white/15 lg:pl-12">
              {services.map((s) => (
                <div key={s.label}>
                  <dt className="eyebrow text-white/55">{s.label}</dt>
                  <dd className="mt-1 font-display text-3xl">{s.time}</dd>
                </div>
              ))}
              <div className="col-span-2">
                <dt className="eyebrow text-white/55">Where</dt>
                <dd className="mt-1 text-lg text-white/90">
                  {content.churchAddress}
                  <a
                    href={directionsUrl(content.churchAddress)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 flex w-fit items-center gap-2 text-sm font-semibold text-gold-300 hover:text-white transition-colors"
                  >
                    <Navigation className="w-4 h-4" aria-hidden="true" />
                    Open in Google Maps
                  </a>
                </dd>
              </div>
            </dl>
          </m.div>
        </div>
      </section>

      {/* Share Testimony Modal */}
      {showTestimonyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="testimony-title"
        >
          <div className="w-full max-w-lg bg-white rounded-[1.5rem] p-7 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 id="testimony-title" className="font-display text-2xl text-forest-950">
                Share your testimony
              </h3>
              <button
                onClick={() => setShowTestimonyModal(false)}
                className="w-9 h-9 rounded-full grid place-items-center text-slate-500 hover:bg-mist-100 cursor-pointer"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {testimonySuccess ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="w-10 h-10 mx-auto text-gold-600" aria-hidden="true" />
                <p className="mt-3 font-semibold text-forest-950">Thank you for sharing what God has done!</p>
                <p className="mt-1 text-sm text-slate-600">Your praise report has been sent to the pastoral team.</p>
              </div>
            ) : (
              <form onSubmit={handleTestimonySubmit} className="mt-6 space-y-4">
                {[
                  { id: "t-name", label: "Your name", value: testimonyName, set: setTestimonyName, placeholder: "e.g. Brother Kojo" },
                  { id: "t-title", label: "Title", value: testimonyTitle, set: setTestimonyTitle, placeholder: "e.g. Breakthrough in employment" },
                ].map((f) => (
                  <div key={f.id}>
                    <label htmlFor={f.id} className="block text-sm font-semibold text-forest-950 mb-1.5">
                      {f.label}
                    </label>
                    <input
                      id={f.id}
                      type="text"
                      required
                      value={f.value}
                      onChange={(e) => f.set(e.target.value)}
                      placeholder={f.placeholder}
                      className="w-full px-4 py-3 bg-mist-50 border border-forest-950/15 rounded-xl text-forest-950 focus:outline-none focus:ring-2 focus:ring-gold-500"
                    />
                  </div>
                ))}
                <div>
                  <label htmlFor="t-body" className="block text-sm font-semibold text-forest-950 mb-1.5">
                    Your praise report
                  </label>
                  <textarea
                    id="t-body"
                    rows={4}
                    required
                    value={testimonyContent}
                    onChange={(e) => setTestimonyContent(e.target.value)}
                    placeholder="Tell us how the Lord answered prayer…"
                    className="w-full px-4 py-3 bg-mist-50 border border-forest-950/15 rounded-xl text-forest-950 focus:outline-none focus:ring-2 focus:ring-gold-500"
                  />
                </div>
                <button type="submit" className="btn-dark w-full justify-center">
                  Send praise report
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
