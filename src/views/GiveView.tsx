import React, { useState } from 'react';
import { m, AnimatePresence } from 'motion/react';
import { PageId, GivingRecord } from '../types';
import { GIVING_DETAILS } from '../data/churchData';
import { useBanners } from '../utils/bannerManager';
import { useSiteContent } from '../utils/contentManager';
import { 
  CreditCard, 
  Smartphone, 
  Building2, 
  ShieldCheck, 
  CheckCircle2, 
  Copy,
  ZoomIn,
  X,
  Download,
  Printer,
  Sparkles,
  ExternalLink,
  ChevronRight,
  ArrowRight
} from 'lucide-react';

import { PageHero } from '../components/PageHero';
interface GiveViewProps {
  onNavigate: (page: PageId) => void;
  onSubmitGiving?: (record: Omit<GivingRecord, 'id' | 'dateSubmitted' | 'status'>) => Promise<void>;
}

export const GiveView: React.FC<GiveViewProps> = ({ onNavigate, onSubmitGiving }) => {
  const { getBanner } = useBanners();
  const { content } = useSiteContent();
  const [selectedFund, setSelectedFund] = useState<string>('FirstFruit');
  const [currency, setCurrency] = useState<'GHS' | 'USD'>('GHS');
  const [amount, setAmount] = useState<string>('100');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [donorName, setDonorName] = useState('');
  const [donorPhone, setDonorPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Mobile Money (MTN MoMo)' | 'Bank Transfer (CBG)'>('Mobile Money (MTN MoMo)');
  const [notes, setNotes] = useState('');
  const [flyerModalOpen, setFlyerModalOpen] = useState(false);
  const [completedReceipt, setCompletedReceipt] = useState<GivingRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const funds = [
    { 
      id: 'FirstFruit', 
      label: 'First Fruit (Malachi 3:10)', 
      desc: '"Bring all the tithes and first fruits into the storehouse, that there may be food in My house..." — Malachi 3:10' 
    },
    { id: 'Offering', label: 'Sunday / General Offering', desc: 'Freewill thanksgiving seed for worship.' },
    { id: 'Pledges', label: 'Pledges & Vows', desc: 'Redeeming sacred vows made before God.' },
    { id: 'Seasonal-Programmes', label: 'Christmas & Crossover Programmes', desc: 'Partner towards worship, media, hospitality, and outreach for our year-end services.' },
    { id: 'Building', label: 'Temple Expansion Project', desc: 'Sanctuary development, seating, and media infrastructure.' },
    { id: 'Missions', label: 'Missions & Community Welfare', desc: 'Benevolence fund aiding widows, orphans, and local outreach.' },
  ];

  const quickAmounts = currency === 'GHS' 
    ? ['50', '100', '200', '500', '1000']
    : ['25', '50', '100', '250', '500'];

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleRecordGiving = async (e: React.FormEvent) => {
    e.preventDefault();
    const prefix = selectedFund.substring(0, 3).toUpperCase();
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const ref = `WT-${prefix}-${randomCode}`;
    const numAmount = parseFloat(amount) || 0;

    const recordData: Omit<GivingRecord, 'id' | 'dateSubmitted' | 'status'> = {
      donorName: donorName.trim() || 'Anonymous Kingdom Giver',
      fund: selectedFund,
      amount: numAmount,
      currency,
      paymentMethod,
      referenceCode: ref,
      phoneOrTxnId: donorPhone.trim() || 'Direct Transfer',
      notes: notes.trim() || undefined,
    };

    setSubmitting(true);
    setSubmitError('');
    try {
      if (onSubmitGiving) await onSubmitGiving(recordData);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'We could not log this payment. Please try again.');
      setSubmitting(false);
      return;
    }

    const receipt: GivingRecord = {
      ...recordData,
      id: `give-${Date.now()}`,
      dateSubmitted: new Date().toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      status: 'pending-verification',
    };

    setCompletedReceipt(receipt);
    setSubmitting(false);
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="page-warm-bg min-h-screen text-slate-900 pb-16 overflow-x-clip">
      {/* Header Banner - ICGC Deep Forest & Gold */}
      <PageHero
        image={getBanner('page_give_hero', '/assets/photos/wisdom-summit-team-red.webp')}
        imagePosition="center 30%"
        eyebrow="Stewardship & generosity"
        title={content.givingHeadline}
        text={content.givingInstructions}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6 sm:space-y-8">
        {/* Official Giving Flyer Banner Display */}
        <div className="bg-forest-900 rounded-2xl p-5 sm:p-8 border border-white/10 shadow-xl overflow-hidden relative">
          <div className="relative z-10 flex flex-col lg:flex-row items-center gap-6 sm:gap-8 justify-between">
            <div className="space-y-3 sm:space-y-4 text-center lg:text-left flex-1">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-md bg-forest-950 border border-white/10 text-gold-400 text-[11px] sm:text-xs font-bold uppercase">
                <span>OFFICIAL CHURCH GIVING FLYER</span>
              </div>
              <h2 className="text-xl sm:text-3xl text-white font-display">
                Direct Channels for Firstfruit, Offerings & Pledges
              </h2>
              <p className="text-emerald-100/90 text-xs sm:text-sm leading-relaxed max-w-xl">
                Send your seed directly via official MTN Mobile Money or CBG Bank Account under 
                <strong className="text-gold-400"> Wisdom Temple (Kokomlemle)</strong>.
              </p>
              
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 sm:gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFlyerModalOpen(true)}
                  className="px-4 sm:px-5 py-2.5 bg-gold-500 hover:bg-gold-400 text-forest-950 font-bold text-xs uppercase tracking-wider rounded-lg shadow-sm transition-colors flex items-center space-x-2 cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                  <span>VIEW FULL GIVING FLYER</span>
                </button>
                <a
                  href="/giving_details_official.jpg"
                  download="Wisdom_Temple_Giving_Details.jpg"
                  className="px-3.5 sm:px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-lg border border-white/20 transition-colors flex items-center space-x-2 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-gold-400" />
                  <span>SAVE FLYER</span>
                </a>
              </div>
            </div>

            {/* Clickable Flyer Preview Thumbnail */}
            <div 
              onClick={() => setFlyerModalOpen(true)}
              className="group relative cursor-pointer rounded-2xl overflow-hidden border-2 border-gold-500/60 shadow-2xl hover:border-gold-300 transition-[background-color,border-color,color,box-shadow,opacity,transform] transform hover:scale-[1.02] shrink-0 max-w-xs sm:max-w-sm w-full bg-black/40"
            >
              <img
                src={getBanner('giving_flyer', '/giving_details_official.jpg')}
                onError={(e) => {
                  const target = e.currentTarget;
                  if (target.src !== 'https://i.imgur.com/DCRspmB.png') {
                    target.src = 'https://i.imgur.com/DCRspmB.png';
                  }
                }}
                alt="Wisdom Temple Giving Details"
                className="w-full h-auto object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute top-2.5 right-2.5">
                <span className="px-2.5 py-1 rounded-md bg-forest-950/85 text-gold-300 text-[11px] font-semibold border border-gold-500/50 shadow-md flex items-center space-x-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>Tap to Enlarge</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Giving Form & Details */}
        {completedReceipt ? (
          /* Official Digital Giving Receipt Confirmation */
          <m.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl p-6 sm:p-10 border-2 border-gold-500/60 shadow-xl space-y-6 max-w-2xl mx-auto"
          >
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-full bg-mist-100 text-forest-700 border-2 border-gold-500 flex items-center justify-center mx-auto shadow-md">
                <CheckCircle2 className="w-8 h-8 text-forest-700" />
              </div>
              <span className="text-xs font-bold text-forest-700 uppercase tracking-wider block">
                OFFICIAL KINGDOM STEWARDSHIP RECEIPT
              </span>
              <h3 className="text-2xl font-black text-forest-900 font-serif-title">
                Giving Successfully Logged
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                Thank you for honoring God with your substance. Your contribution reference has been registered with the Wisdom Temple Treasury.
              </p>
            </div>

            {/* Receipt Details Card */}
            <div className="bg-gold-50 rounded-2xl p-5 sm:p-6 border border-gold-500/50 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gold-200 pb-3">
                <div>
                  <span className="text-[10px] uppercase text-forest-700 font-bold block">REFERENCE CODE</span>
                  <span className="text-lg font-black text-forest-900 tracking-wide">
                    {completedReceipt.referenceCode}
                  </span>
                </div>
                <button
                  onClick={() => copyToClipboard(completedReceipt.referenceCode, 'receipt-ref')}
                  className="px-3 py-1.5 bg-white hover:bg-slate-50 text-forest-900 rounded-lg border border-gold-500 text-xs font-bold flex items-center space-x-1 cursor-pointer shadow-xs"
                >
                  {copiedKey === 'receipt-ref' ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-gold-500" />}
                  <span>{copiedKey === 'receipt-ref' ? 'Copied' : 'Copy Code'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block">Giver Name</span>
                  <strong className="text-slate-900 font-semibold">{completedReceipt.donorName}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Giving Purpose</span>
                  <strong className="text-slate-900 font-semibold">{completedReceipt.fund}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Amount Seeded</span>
                  <strong className="text-emerald-900 text-sm font-black">
                    {completedReceipt.currency === 'GHS' ? 'GH₵' : '$'} {completedReceipt.amount.toFixed(2)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Payment Channel</span>
                  <strong className="text-slate-900 font-semibold">{completedReceipt.paymentMethod}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Contact / Txn ID</span>
                  <span className="text-slate-700">{completedReceipt.phoneOrTxnId}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Status</span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                    ● Recorded / Pending Audit
                  </span>
                </div>
              </div>

              {completedReceipt.notes && (
                <div className="pt-2 border-t border-gold-200 text-xs">
                  <span className="text-slate-500 block">Prayer Petition / Notes:</span>
                  <p className="text-slate-800 italic mt-0.5">"{completedReceipt.notes}"</p>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={handlePrintReceipt}
                className="flex-1 py-3 px-4 bg-forest-900 hover:bg-forest-800 text-white font-bold text-xs rounded-xl shadow transition-[background-color,border-color,color,box-shadow,opacity,transform] flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-gold-300" />
                <span>PRINT / SAVE RECEIPT</span>
              </button>
              <button
                type="button"
                onClick={() => setCompletedReceipt(null)}
                className="flex-1 py-3 px-4 bg-white hover:bg-slate-50 text-forest-700 border border-mist-400 font-bold text-xs rounded-xl transition-[background-color,border-color,color,box-shadow,opacity,transform] cursor-pointer text-center"
              >
                Log Another Seed
              </button>
            </div>

            <div className="p-3 bg-mist-100 rounded-xl border border-mist-400 text-center text-[11px] text-slate-600">
              <span>Admin & Treasury Notice: This record has been saved and can be reconciled in the </span>
              <button 
                onClick={() => onNavigate('admin')}
                className="font-bold text-forest-700 underline hover:text-forest-900 cursor-pointer"
              >
                Staff Portal
              </button>.
            </div>
          </m.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
            {/* Left Column: Fund Selection & Giving Form */}
            <div className="lg:col-span-7 bg-white rounded-3xl p-5 sm:p-8 border border-mist-300 shadow-sm space-y-6">
              <div>
                <span className="text-[11px] sm:text-xs text-forest-700 font-bold uppercase tracking-wider block mb-1">
                  STEP 1: SELECT PURPOSE & AMOUNT
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-forest-900 font-serif-title">
                  Where to Direct Your Seed
                </h2>
              </div>

              {/* Funds List */}
              <div className="space-y-2.5">
                {funds.map((f) => (
                  <div
                    key={f.id}
                    onClick={() => setSelectedFund(f.id)}
                    className={`p-3.5 sm:p-4 rounded-2xl border transition-[background-color,border-color,color,box-shadow,opacity,transform] cursor-pointer ${
                      selectedFund === f.id
                        ? 'border-gold-500 bg-gold-50 shadow-xs ring-1 ring-gold-500'
                        : 'border-mist-300 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-forest-900 text-xs sm:text-sm">{f.label}</span>
                      <input
                        type="radio"
                        name="giving-fund"
                        aria-label={f.label}
                        checked={selectedFund === f.id}
                        onChange={() => setSelectedFund(f.id)}
                        className="text-gold-500 focus:ring-gold-500"
                      />
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-600 mt-1 leading-snug">{f.desc}</p>
                  </div>
                ))}
              </div>

              {/* Currency & Amount */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] sm:text-xs text-forest-700 font-bold uppercase tracking-wider">
                    AMOUNT & CURRENCY
                  </span>
                  <div className="flex items-center space-x-1 bg-mist-100 p-1 rounded-lg text-xs font-bold border border-mist-400">
                    <button
                      type="button"
                      onClick={() => setCurrency('GHS')}
                      className={`px-3 py-1 rounded-md transition-[background-color,border-color,color,box-shadow,opacity,transform] cursor-pointer ${
                        currency === 'GHS' ? 'bg-forest-900 text-white shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      ₵ GHS
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrency('USD')}
                      className={`px-3 py-1 rounded-md transition-[background-color,border-color,color,box-shadow,opacity,transform] cursor-pointer ${
                        currency === 'USD' ? 'bg-forest-900 text-white shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      $ USD
                    </button>
                  </div>
                </div>

                {/* Quick Amount Chips */}
                <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                  {quickAmounts.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setAmount(q)}
                      className={`py-2 px-1 text-center rounded-xl text-xs font-bold border transition-[background-color,border-color,color,box-shadow,opacity,transform] cursor-pointer truncate ${
                        amount === q
                          ? 'bg-forest-900 text-gold-300 border-forest-900 shadow'
                          : 'bg-white text-slate-700 border-mist-300 hover:bg-mist-100'
                      }`}
                    >
                      {currency === 'GHS' ? '₵' : '$'}{q}
                    </button>
                  ))}
                </div>

                {/* Custom Input */}
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-500">
                    {currency === 'GHS' ? '₵' : '$'}
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Enter custom amount"
                    className="w-full pl-10 pr-4 py-3 bg-mist-50 border border-mist-300 rounded-xl text-forest-900 font-bold text-base sm:text-lg focus:outline-none focus:ring-2 focus:ring-gold-500"
                  />
                </div>
              </div>

              {/* Step 2: Log / Record Your Payment Form */}
              <form onSubmit={handleRecordGiving} className="pt-4 border-t border-slate-100 space-y-4">
                <div>
                  <span className="text-[11px] sm:text-xs text-forest-700 font-bold uppercase tracking-wider block mb-0.5">
                    STEP 2: GIVER DETAILS & LOG PAYMENT
                  </span>
                  <p className="text-xs text-slate-500">
                    Fill in your details below so the church office can attribute your gift and issue your reference.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-forest-900 uppercase mb-1">
                      Your Full Name
                    </label>
                    <input
                      type="text"
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      placeholder="e.g. Samuel Annan"
                      className="w-full px-3.5 py-2.5 bg-mist-50 border border-mist-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-gold-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-forest-900 uppercase mb-1">
                      Phone / MoMo Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={donorPhone}
                      onChange={(e) => setDonorPhone(e.target.value)}
                      placeholder="e.g. 024 123 4567 or Txn ID"
                      className="w-full px-3.5 py-2.5 bg-mist-50 border border-mist-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-gold-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label htmlFor="give-channel" className="block text-[11px] font-bold text-forest-900 uppercase mb-1">
                      Payment Channel Used
                    </label>
                    <select
                      id="give-channel"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 bg-mist-50 border border-mist-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-gold-500"
                    >
                      <option value="Mobile Money (MTN MoMo)">Mobile Money (MTN MoMo)</option>
                      <option value="Bank Transfer (CBG)">Bank Transfer (CBG)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-forest-900 uppercase mb-1">
                      Prayer Petition or Notes (Optional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Thanksgiving for promotion"
                      className="w-full px-3.5 py-2.5 bg-mist-50 border border-mist-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-gold-500"
                    />
                  </div>
                </div>

                {submitError && <p role="alert" className="text-sm text-red-700">{submitError}</p>}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-gold-500 hover:bg-gold-400 text-forest-950 font-bold text-xs uppercase tracking-wider rounded-lg shadow-sm transition-colors cursor-pointer flex items-center justify-center space-x-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{submitting ? 'VERIFYING SUBMISSION…' : 'LOG PAYMENT & GET DIGITAL RECEIPT'}</span>
                </button>
              </form>
            </div>

            {/* Right Column: Church Payment Channels & Official Accounts */}
            <div className="lg:col-span-5 space-y-5 sm:space-y-6">
              {/* Mobile Money Card */}
              <div className="bg-white rounded-3xl p-5 sm:p-8 border border-mist-300 shadow-sm space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-mist-100 text-forest-700 border border-mist-400 flex items-center justify-center">
                    <Smartphone className="w-5 h-5 text-gold-500" />
                  </div>
                  <div>
                    <h3 className="font-bold text-forest-900 text-base font-serif-title">Mobile Money (MoMo)</h3>
                    <p className="text-[11px] text-slate-500">Firstfruit, Offering & Pledges</p>
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  {/* Official MTN MoMo Number from Church Flyer */}
                  <div className="p-4 bg-gold-50 rounded-2xl border-2 border-gold-500/40 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase tracking-wider text-forest-700 font-bold block">
                        OFFICIAL CHURCH MOMO NUMBER
                      </span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(content.givingMomoMtn, 'mtn')}
                        className="px-2.5 py-1 bg-white text-forest-900 hover:bg-forest-900 hover:text-white rounded-lg border border-gold-500 text-[11px] font-bold transition-[background-color,border-color,color,box-shadow,opacity,transform] flex items-center space-x-1 cursor-pointer shadow-xs"
                        title="Copy MTN MoMo Number"
                      >
                        {copiedKey === 'mtn' ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-gold-500" />}
                        <span>{copiedKey === 'mtn' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>

                    <div className="text-xl sm:text-2xl text-forest-900 font-black tracking-wider">
                      {content.givingMomoMtn}
                    </div>

                    <div className="text-xs text-slate-700 bg-white/80 p-2 rounded-lg border border-gold-200">
                      Account Name: <strong className="text-forest-900">{content.givingMomoAccountName}</strong>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Send directly from your MTN, Telecel, or AT wallet to this number. Use your name or reference in the memo.
                </p>
              </div>

              {/* Bank Transfer Card */}
              <div className="bg-white rounded-3xl p-5 sm:p-8 border border-mist-300 shadow-sm space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-mist-100 text-forest-700 border border-mist-400 flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-gold-500" />
                  </div>
                  <div>
                    <h3 className="font-bold text-forest-900 text-base font-serif-title">Bank Account</h3>
                    <p className="text-[11px] text-slate-500">{content.givingBankName}</p>
                  </div>
                </div>

                <div className="p-4 bg-mist-50 rounded-2xl border-2 border-mist-300 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-0.5">
                      <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block">
                        BANK NAME
                      </span>
                      <strong className="text-sm text-forest-900 block">
                        {content.givingBankName}
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                    <div className="space-y-0.5">
                      <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block">
                        ACCOUNT NUMBER
                      </span>
                      <span className="text-sm sm:text-base text-forest-900 font-black tracking-wide block">
                        {content.givingBankAccountNumber}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(content.givingBankAccountNumber, 'cbg-acc')}
                      className="px-2.5 py-1 bg-white text-forest-900 hover:bg-forest-900 hover:text-white rounded-lg border border-mist-300 text-[11px] font-bold transition-[background-color,border-color,color,box-shadow,opacity,transform] flex items-center space-x-1 cursor-pointer"
                      title="Copy Account Number"
                    >
                      {copiedKey === 'cbg-acc' ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-gold-500" />}
                      <span>{copiedKey === 'cbg-acc' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <div className="pt-2 border-t border-slate-200">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block">
                      ACCOUNT NAME
                    </span>
                    <span className="text-xs font-semibold text-slate-800">
                      {content.givingBankAccountName}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500">
                  Pay via CBG Mobile App, online banking, USSD, or direct counter deposit at any CBG branch nationwide.
                </p>
              </div>

              {/* Online Payment Card (Card / International) */}
              {GIVING_DETAILS.online.paymentUrl && (
                <div className="bg-white rounded-3xl p-5 sm:p-8 border border-mist-300 shadow-sm space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-mist-100 text-forest-700 border border-mist-400 flex items-center justify-center">
                      <CreditCard className="w-5 h-5 text-gold-500" />
                    </div>
                    <div>
                      <h3 className="font-bold text-forest-900 text-base font-serif-title">International & Cards</h3>
                      <p className="text-[11px] text-slate-500">Visa, Mastercard, & Diaspora Giving</p>
                    </div>
                  </div>
  
                  <a
                    href={GIVING_DETAILS.online.paymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-3 bg-mist-50 rounded-xl border border-mist-300 text-xs text-forest-700 font-semibold truncate hover:border-gold-500 transition-colors"
                  >
                    {GIVING_DETAILS.online.paymentUrl}
                  </a>
  
                  <div className="flex items-center space-x-2 text-[11px] text-forest-700 bg-mist-100 p-2.5 rounded-xl border border-mist-400">
                    <ShieldCheck className="w-4 h-4 shrink-0 text-gold-500" />
                    <span>SSL Encrypted & Certified Church Gateway</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Accountability & Integrity Pledge */}
        <div className="bg-forest-900 text-white rounded-3xl p-6 sm:p-12 border border-forest-700 space-y-4 shadow-xl">
          <div className="flex items-center space-x-2 text-gold-300 text-xs font-bold uppercase">
            <ShieldCheck className="w-4 h-4" />
            <span>FINANCIAL INTEGRITY & GOVERNANCE</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold font-serif-title text-white">Our Stewardship Commitment</h3>
          <p className="text-emerald-100/90 text-xs sm:text-sm leading-relaxed max-w-3xl">
            At Wisdom Temple, we manage all kingdom funds with the highest standard of ethical governance, financial auditing, and biblical stewardship. Every cedi given fuels ministry operations, gospel outreach, pastoral care, and community benevolence. Audited accounts are reported annually to the Church Council.
          </p>
        </div>
      </div>

      {/* Official Giving Flyer Modal */}
      <AnimatePresence>
        {flyerModalOpen && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md"
            onClick={() => setFlyerModalOpen(false)}
          >
            <m.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-forest-950 rounded-3xl overflow-hidden border border-gold-500/50 shadow-2xl p-4 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-forest-700 pb-3">
                <div>
                  <h3 className="font-bold text-white text-base sm:text-lg font-serif-title">Official Giving Details Flyer</h3>
                  <p className="text-xs text-emerald-300/80">Wisdom Temple (Kokomlemle)</p>
                </div>
                <button
                  onClick={() => setFlyerModalOpen(false)}
                  className="p-2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full cursor-pointer transition-[background-color,border-color,color,box-shadow,opacity,transform]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="max-h-[75vh] overflow-auto rounded-2xl flex items-center justify-center bg-black/50">
                <img
                  src={getBanner('giving_flyer', '/giving_details_official.jpg')}
                  onError={(e) => {
                    const target = e.currentTarget;
                    if (target.src !== 'https://i.imgur.com/DCRspmB.png') {
                      target.src = 'https://i.imgur.com/DCRspmB.png';
                    }
                  }}
                  alt="Official Giving Flyer"
                  className="w-full h-auto max-h-[70vh] object-contain rounded-xl shadow-lg"
                  referrerPolicy="no-referrer"
                />
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-emerald-200/90">
                <div className="flex items-center space-x-2">
                  <span>MoMo: <strong className="text-white">0555577099</strong></span>
                  <span>•</span>
                  <span>CBG: <strong className="text-white">0523529100002</strong></span>
                </div>
                <a
                  href="/giving_details_official.jpg"
                  download="Wisdom_Temple_Giving.jpg"
                  className="px-4 py-2 bg-gold-500 hover:bg-gold-400 text-forest-950 font-bold rounded-lg text-xs uppercase tracking-wider flex items-center space-x-1.5 cursor-pointer shadow-sm transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download High-Res Flyer</span>
                </a>
              </div>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};
