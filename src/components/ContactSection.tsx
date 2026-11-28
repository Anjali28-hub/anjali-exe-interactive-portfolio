import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, Mail, Send, X } from 'lucide-react';
import { contactData, PASTEL_THEMES } from '../data/portfolioData';
import { PixelGamepad, PixelHeart, PixelStar } from './PixelIcons';
import { ScrollReveal } from './ScrollReveal';

export const ContactSection: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [questType, setQuestType] = useState('Design Collaboration');
  const [messageText, setMessageText] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [modalOpen]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contactData.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard permission is unavailable
      window.location.href = `mailto:${contactData.email}`;
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !senderEmail.trim() || !messageText.trim()) return;
    setSubmitted(true);
  };

  const handleResetModal = () => {
    setSubmitted(false);
    setSenderName('');
    setSenderEmail('');
    setMessageText('');
    setModalOpen(false);
  };

  return (
    <section
      id="contact"
      className="py-16 sm:py-20 lg:py-24 bg-[#FFF3F8]/75 dark:bg-[#191526] border-t-[2.5px] border-[#252136]/15 dark:border-[#C4B5FD]/20"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="pixel-card rounded-3xl bg-[#FFFFFF] dark:bg-[#1D192B] p-7 sm:p-10 lg:p-14 relative overflow-hidden">
            {/* Corner Pixel Decorations */}
            <div className="hidden md:flex items-center gap-2 absolute top-6 right-8" aria-hidden="true">
              <PixelStar className="w-6 h-6 text-[#252136] dark:text-[#FFE885] animate-float-slow" />
              <PixelHeart className="w-6 h-6 text-[#252136] dark:text-[#FFBBD9] animate-float-gentle" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Left: Friendly Arcade Invitation */}
              <div className="lg:col-span-7 space-y-5">
                <div className="flex items-center gap-2">
                  <PixelGamepad className="w-6 h-6 text-[#252136] dark:text-[#D9C4FF]" />
                  <p className="font-pixel text-xs sm:text-sm tracking-wide text-[#5B35B5] dark:text-[#D5C2FF]">
                    INSERT COIN · CO-OP MODE
                  </p>
                </div>

                <h2
                  className="font-display font-extrabold tracking-tight text-[#1D1B2A] dark:text-[#F4F1FA]"
                  style={{ fontSize: 'clamp(2rem, 4.2vw, 3.5rem)', textWrap: 'balance' }}
                >
                  {contactData.heading}
                </h2>

                <p className="text-base sm:text-lg text-[#4A445E] dark:text-[#C9C3DC] leading-relaxed max-w-xl">
                  {contactData.message}
                </p>

                {/* Primary Contact Buttons & Copyable Email */}
                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold bg-[#FFE885] hover:bg-[#FFD952] text-[#1D1B2A] dark:bg-[#D9C4FF] dark:hover:bg-[#E7D8FF] dark:text-[#13111C] pixel-btn whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D3FD8]"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>{contactData.ctaLabel}</span>
                  </button>

                  <a
                    href={`mailto:${contactData.email}`}
                    className="inline-flex items-center gap-2 min-h-[48px] px-5 py-3 rounded-xl text-sm sm:text-base font-semibold bg-[#DCFAEB] hover:bg-[#C0F5DB] text-[#12261D] dark:bg-[#234D3C] dark:hover:bg-[#2C614C] dark:text-[#F4F1FA] pixel-btn whitespace-nowrap shrink-0"
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                    <span>{contactData.email}</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    aria-label="Copy email address"
                    className="inline-flex items-center gap-1.5 min-h-[48px] px-4 py-3 rounded-xl text-sm font-semibold bg-[#F7F3FF] hover:bg-[#EFE7FF] dark:bg-[#241E38] dark:hover:bg-[#31294B] text-[#1D1B2A] dark:text-[#F4F1FA] pixel-btn whitespace-nowrap shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-[#126E47] dark:text-[#9CF3C8]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Right: Social Media Links */}
              <div className="lg:col-span-5 space-y-3">
                <p className="font-pixel text-xs text-[#4A445E] dark:text-[#C9C3DC] mb-2">
                  FIND ME AROUND THE WEB
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                  {contactData.socials.map((social) => {
                    const theme = PASTEL_THEMES[social.tone];
                    return (
                      <a
                        key={social.id}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`pixel-card pixel-card-interactive rounded-xl px-4 py-3.5 flex items-center justify-between gap-3 ${theme.softBg} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D3FD8]`}
                      >
                        <div className="min-w-0">
                          <span className="font-display font-bold text-base text-[#1D1B2A] dark:text-[#F4F1FA] block">
                            {social.label}
                          </span>
                          <span className={`text-xs font-medium truncate block ${theme.accentText}`}>
                            {social.handle}
                          </span>
                        </div>
                        <ArrowUpRight
                          className="w-4 h-4 text-[#1D1B2A] dark:text-[#F4F1FA] shrink-0"
                          aria-hidden="true"
                        />
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>

      {/* Interactive Co-Op Quick Message Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="coop-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#13111C]/75 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="pixel-card rounded-2xl bg-[#FDFBF7] dark:bg-[#1D192B] w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#FFE885] dark:bg-[#312B16] border-b-[2.5px] border-[#252136] dark:border-[#C4B5FD]/60 flex items-center justify-between">
              <span id="coop-modal-title" className="font-pixel text-xs text-[#1D1B2A] dark:text-[#FFE994]">
                SEND A MESSAGE TO ANJALI
              </span>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close message dialog"
                className="w-9 h-9 rounded-lg bg-[#FFFFFF] dark:bg-[#241E38] text-[#1D1B2A] dark:text-[#F4F1FA] border-2 border-[#252136] dark:border-[#C4B5FD] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {submitted ? (
              <div className="p-6 sm:p-8 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-xl bg-[#A6F0CC] dark:bg-[#234D3C] border-2 border-[#252136] dark:border-[#C4B5FD] flex items-center justify-center">
                  <Check className="w-7 h-7 text-[#12261D] dark:text-[#9CF3C8]" />
                </div>
                <h3 className="font-display text-2xl font-bold text-[#1D1B2A] dark:text-[#F4F1FA]">
                  Quest Note Ready!
                </h3>
                <p className="text-sm sm:text-base text-[#4A445E] dark:text-[#C9C3DC]">
                  Thanks for reaching out, {senderName}! You can also send this directly via your email app or reach me at{' '}
                  <span className="font-semibold text-[#1D1B2A] dark:text-white">{contactData.email}</span>.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <a
                    href={`mailto:${contactData.email}?subject=${encodeURIComponent(
                      `[Portfolio Co-Op] ${questType} from ${senderName}`
                    )}&body=${encodeURIComponent(messageText)}`}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#A6F0CC] text-[#12261D] pixel-btn"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Open Email App</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleResetModal}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#FFFFFF] dark:bg-[#241E38] text-[#1D1B2A] dark:text-[#F4F1FA] pixel-btn"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitForm} className="p-6 space-y-4">
                <div>
                  <label
                    htmlFor="coop-name"
                    className="block text-xs font-pixel text-[#4A445E] dark:text-[#C9C3DC] mb-1.5"
                  >
                    YOUR NAME
                  </label>
                  <input
                    id="coop-name"
                    type="text"
                    required
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Player Two"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#13111C] border-2 border-[#252136] dark:border-[#C4B5FD]/60 text-sm text-[#1D1B2A] dark:text-[#F4F1FA] focus:outline-none focus:ring-2 focus:ring-[#6D3FD8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="coop-email"
                    className="block text-xs font-pixel text-[#4A445E] dark:text-[#C9C3DC] mb-1.5"
                  >
                    YOUR EMAIL
                  </label>
                  <input
                    id="coop-email"
                    type="email"
                    required
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#13111C] border-2 border-[#252136] dark:border-[#C4B5FD]/60 text-sm text-[#1D1B2A] dark:text-[#F4F1FA] focus:outline-none focus:ring-2 focus:ring-[#6D3FD8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="coop-quest"
                    className="block text-xs font-pixel text-[#4A445E] dark:text-[#C9C3DC] mb-1.5"
                  >
                    QUEST TYPE
                  </label>
                  <select
                    id="coop-quest"
                    value={questType}
                    onChange={(e) => setQuestType(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#13111C] border-2 border-[#252136] dark:border-[#C4B5FD]/60 text-sm text-[#1D1B2A] dark:text-[#F4F1FA] focus:outline-none focus:ring-2 focus:ring-[#6D3FD8]"
                  >
                    <option value="Design Collaboration">Design Collaboration</option>
                    <option value="UI/UX & Frontend Build">UI/UX &amp; Frontend Build</option>
                    <option value="Creative Chat">Just Saying Hello</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="coop-message"
                    className="block text-xs font-pixel text-[#4A445E] dark:text-[#C9C3DC] mb-1.5"
                  >
                    MESSAGE
                  </label>
                  <textarea
                    id="coop-message"
                    rows={4}
                    required
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Tell me about your idea or project..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] dark:bg-[#13111C] border-2 border-[#252136] dark:border-[#C4B5FD]/60 text-sm text-[#1D1B2A] dark:text-[#F4F1FA] focus:outline-none focus:ring-2 focus:ring-[#6D3FD8]"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-[#4A445E] dark:text-[#C9C3DC] hover:text-[#1D1B2A] dark:hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold bg-[#A6F0CC] hover:bg-[#8CE8BC] text-[#12261D] pixel-btn whitespace-nowrap"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send Message</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
