import React, { useState } from 'react';
import { PageId } from '../types';
import { useSiteContent } from '../utils/contentManager';
import { ICGCLogo } from './ICGCLogo';
import {
  Clock,
  MapPin,
  Phone,
  Mail,
  Heart,
  CheckCircle2,
  Youtube,
  Facebook,
  Instagram,
  Music2,
} from 'lucide-react';
import { Colonnade } from './Colonnade';

interface FooterProps {
  onNavigate: (page: PageId, subTab?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { content } = useSiteContent();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubmitted, setNewsletterSubmitted] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (newsletterEmail.trim()) {
      setNewsletterSubmitted(true);
      setNewsletterEmail('');
    }
  };

  const socials = [
    { href: content.socialYoutube, label: 'YouTube', Icon: Youtube },
    { href: content.socialFacebook, label: 'Facebook', Icon: Facebook },
    { href: content.socialInstagram, label: 'Instagram', Icon: Instagram },
    { href: content.socialTiktok, label: 'TikTok', Icon: Music2 },
  ].filter((s) => s.href);

  const handleNav = (page: PageId, subTab?: string) => {
    onNavigate(page, subTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-forest-950 text-emerald-100/85 relative overflow-hidden" id="main-footer">
      {/* Newsletter / Bulletin Bar */}
      <div className="border-b border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7">
              <div className="eyebrow text-gold-300 mb-3">
                {content.bulletinEyebrow}
              </div>
              <h3 className="text-2xl sm:text-3xl text-white font-serif-title">
                {content.bulletinTitle}
              </h3>
              <p className="text-[0.95rem] text-emerald-100/80 mt-2 max-w-xl">
                {content.bulletinDescription}
              </p>
            </div>

            <div className="lg:col-span-5">
              {newsletterSubmitted ? (
                <div className="p-3.5 bg-forest-850 border border-forest-500 rounded-xl flex items-center space-x-3 text-emerald-200">
                  <CheckCircle2 className="w-5 h-5 text-gold-300 shrink-0" />
                  <span className="text-xs font-medium">Thank you for subscribing! You will receive our next church bulletin.</span>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="flex-1 min-h-[3.25rem] px-5 bg-white/5 border border-white/20 rounded-full text-white placeholder-emerald-100/50 text-[0.95rem] focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-gold-400"
                  />
                  <button
                    type="submit"
                    className="btn-primary"
                  >
                    Subscribe
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main footer: brand, visit, explore, contact */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-16 pb-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-6">
            <button onClick={() => handleNav('home')} className="cursor-pointer rounded-md" aria-label="ICGC Wisdom Temple home">
              <ICGCLogo size="lg" variant="horizontal" theme="dark" />
            </button>
            <p className="max-w-sm text-[0.95rem] leading-relaxed text-emerald-100/85">
              {content.footerConnectDescription}
            </p>
            <dl className="grid grid-cols-2 gap-4 max-w-sm">
              <div>
                <dt className="eyebrow text-gold-300">{content.sundayServiceDay}</dt>
                <dd className="mt-1 font-display text-2xl text-white">{content.sundayServiceTime}</dd>
              </div>
              <div>
                <dt className="eyebrow text-gold-300">{content.midweekServiceDay}</dt>
                <dd className="mt-1 font-display text-2xl text-white">{content.midweekServiceTime}</dd>
              </div>
            </dl>
            {socials.length > 0 && (
              <ul className="flex items-center gap-2.5" aria-label="Social media">
                {socials.map(({ href, label, Icon }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                      title={label}
                      className="w-10 h-10 rounded-full border border-white/20 text-white hover:bg-gold-400 hover:border-gold-400 hover:text-forest-950 flex items-center justify-center transition-colors"
                    >
                      <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Visit */}
          <div className="lg:col-span-3">
            <h4 className="eyebrow text-gold-300">Visit us</h4>
            <ul className="mt-5 space-y-4 text-[0.95rem]">
              <li className="flex gap-3">
                <MapPin className="w-5 h-5 text-gold-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="leading-relaxed text-emerald-100/90">{content.churchAddress}</span>
              </li>
              <li className="flex gap-3">
                <Clock className="w-5 h-5 text-gold-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="leading-relaxed text-emerald-100/90">
                  <span className="block text-white font-medium">Office hours</span>
                  {content.officeHours}
                </span>
              </li>
            </ul>
            <button onClick={() => handleNav('new-here')} className="mt-6 text-link text-white">
              Plan your visit
            </button>
          </div>

          {/* Explore */}
          <nav className="lg:col-span-2" aria-label="Footer">
            <h4 className="eyebrow text-gold-300">Explore</h4>
            <ul className="mt-5 space-y-3 text-[0.95rem]">
              {([
                ['about', 'About us'],
                ['watch-listen', 'Sermons'],
                ['ministries', 'Ministries'],
                ['events', 'Events'],
                ['gallery', 'Gallery'],
                ['prayer', 'Prayer requests'],
              ] as [PageId, string][]).map(([page, label]) => (
                <li key={page}>
                  <button onClick={() => handleNav(page)} className="text-emerald-100/90 hover:text-gold-300 transition-colors cursor-pointer">
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact */}
          <div className="lg:col-span-3">
            <h4 className="eyebrow text-gold-300">Contact</h4>
            <ul className="mt-5 space-y-4 text-[0.95rem]">
              <li className="flex gap-3">
                <Phone className="w-5 h-5 text-gold-400 shrink-0 mt-0.5" aria-hidden="true" />
                <a
                  href={`https://wa.me/233${content.churchWhatsApp.replace(/^0/, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-100/90 hover:text-gold-300 transition-colors"
                >
                  <span className="block text-white font-medium">WhatsApp / Phone</span>
                  {content.churchPhone}
                </a>
              </li>
              <li className="flex gap-3">
                <Mail className="w-5 h-5 text-gold-400 shrink-0 mt-0.5" aria-hidden="true" />
                <a href={`mailto:${content.churchEmail}`} className="min-w-0 break-words text-emerald-100/90 hover:text-gold-300 transition-colors">
                  <span className="block text-white font-medium">Email</span>
                  {content.churchEmail}
                </a>
              </li>
            </ul>
            <button onClick={() => handleNav('give')} className="mt-6 btn-primary !min-h-11 !text-sm">
              <Heart className="w-4 h-4" aria-hidden="true" />
              Give online
            </button>
          </div>
        </div>

        {/* The house, signed off: the colonnade and Proverbs 9:1 */}
        <div className="mt-16 flex flex-col items-center text-center">
          <Colonnade size="sm" className="!max-w-[11rem]" />
          <p className="mt-6 font-display italic text-xl sm:text-2xl text-white/90">
            “Wisdom hath builded her house.”
          </p>
          <p className="mt-2 eyebrow text-gold-300">Proverbs 9:1</p>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center text-sm text-emerald-100/70 gap-3 pb-16 sm:pb-6">
          <p>© {new Date().getFullYear()} {content.footerCopyrightNotice}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:pr-20">
            <button onClick={() => handleNav('about', 'beliefs')} className="hover:text-white transition-colors cursor-pointer">
              Statement of Faith
            </button>
            <button onClick={() => handleNav('contact')} className="hover:text-white transition-colors cursor-pointer">
              Privacy
            </button>
            <button onClick={() => handleNav('admin')} className="hover:text-white transition-colors cursor-pointer">
              Staff login
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
