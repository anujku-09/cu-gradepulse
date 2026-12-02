import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Heart,
  Send,
  Sparkles,
  CheckCircle,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { getGlobalHearts, incrementGlobalHearts } from '../services/heartCounter';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSection?: string;
  globalHearts?: number;
  onHeartsUpdated?: (newTotal: number) => void;
}

interface FloatingBurst {
  id: number;
  offsetX: number;
}

const QUICK_TAGS = [
  { id: 'saved-sgpa', label: '🔥 Saved my SGPA' },
  { id: 'cuims-paste', label: '⚡ CUIMS Paste worked' },
  { id: 'swap-helped', label: '🔄 Subject Swap helped' },
  { id: 'accurate-cutoffs', label: '🎯 Accurate cutoffs' },
  { id: 'bug-scheme', label: '🐛 Wrong scheme / bug' },
  { id: 'feature-idea', label: '💡 Feature request' },
];

const RATING_LABELS: Record<number, { text: string; color: string }> = {
  1: { text: 'Needs fixes', color: 'text-rose-400' },
  2: { text: 'Could be better', color: 'text-orange-400' },
  3: { text: 'Pretty useful', color: 'text-amber-300' },
  4: { text: 'Loved it!', color: 'text-cyan-300' },
  5: { text: 'Life-saver! 🔥', color: 'text-emerald-300' },
};

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  defaultSection = "Batch '24 • Sem 5",
  globalHearts: initialGlobalHearts = 0,
  onHeartsUpdated,
}) => {
  const [heartsCount, setHeartsCount] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('cu_gradepulse_user_hearts') || '0', 10) || 0;
    } catch {
      return 0;
    }
  });

  const [globalHearts, setGlobalHearts] = useState<number>(initialGlobalHearts);
  const [rating, setRating] = useState<number>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [studentName, setStudentName] = useState<string>('');
  const [studentSection, setStudentSection] = useState<string>(defaultSection);
  const [hasEditedSection, setHasEditedSection] = useState<boolean>(false);
  const [message, setMessage] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [heartBurst, setHeartBurst] = useState<boolean>(false);
  const [floatingBursts, setFloatingBursts] = useState<FloatingBurst[]>([]);

  const burstIdRef = useRef(0);
  const closeTimerRef = useRef<number | null>(null);

  // Sync section when batch/semester changes unless user manually typed one
  useEffect(() => {
    if (!hasEditedSection) {
      setStudentSection(defaultSection);
    }
  }, [defaultSection, hasEditedSection]);

  // Sync external initialGlobalHearts prop (never lower the current display)
  useEffect(() => {
    if (initialGlobalHearts > 0) {
      setGlobalHearts((prev) => Math.max(prev, initialGlobalHearts));
    }
  }, [initialGlobalHearts]);

  // Fetch live count whenever modal opens & support Escape key dismissal
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setSubmitError(null);

    getGlobalHearts().then((count) => {
      if (isMounted && count > 0) {
        setGlobalHearts((prev) => {
          const next = Math.max(prev, count);
          onHeartsUpdated?.(next);
          return next;
        });
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      isMounted = false;
      window.removeEventListener('keydown', handleKeyDown);
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [isOpen, onClose, onHeartsUpdated]);

  if (!isOpen) return null;

  const toggleTag = (label: string) => {
    setSubmitError(null);
    setSelectedTags((prev) =>
      prev.includes(label) ? prev.filter((t) => t !== label) : [...prev, label]
    );
  };

  const handleHeartClick = async () => {
    const newPersonalCount = heartsCount + 1;
    setHeartsCount(newPersonalCount);
    setHeartBurst(true);
    setTimeout(() => setHeartBurst(false), 260);

    // Floating "+1" micro-burst
    const id = ++burstIdRef.current;
    const offsetX = Math.round((Math.random() - 0.5) * 44);
    setFloatingBursts((prev) => [...prev.slice(-6), { id, offsetX }]);
    setTimeout(() => {
      setFloatingBursts((prev) => prev.filter((b) => b.id !== id));
    }, 700);

    // Optimistic increment immediately reflected in Navbar, Footer, and Modal
    setGlobalHearts((prev) => {
      const next = prev + 1;
      onHeartsUpdated?.(next);
      return next;
    });

    try {
      localStorage.setItem('cu_gradepulse_user_hearts', newPersonalCount.toString());
    } catch {
      // Ignore storage error
    }

    try {
      confetti({
        particleCount: newPersonalCount % 5 === 0 ? 45 : 18,
        spread: 55,
        origin: { y: 0.48 },
        colors: ['#f43f5e', '#ec4899', '#fb7185', '#06b6d4', '#fbbf24'],
      });
    } catch {
      // Ignore confetti error
    }

    // Serialized cloud increment; keep monotonic max so rapid clicks never flicker backwards
    const updatedCloudCount = await incrementGlobalHearts();
    if (updatedCloudCount > 0) {
      setGlobalHearts((prev) => {
        const next = Math.max(prev, updatedCloudCount);
        onHeartsUpdated?.(next);
        return next;
      });
    }
  };

  const canSubmit = message.trim().length > 0 || selectedTags.length > 0;

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);

    const senderName = studentName.trim() || 'Anonymous Student';
    const senderSection = studentSection.trim() || defaultSection;
    const tagsSummary = selectedTags.length > 0 ? selectedTags.join(', ') : 'None';
    const cleanMsg = message.trim() || '(Submitted via quick rating & feedback chips)';

    const payloadText = [
      `⭐ Rating: ${rating}/5 (${RATING_LABELS[rating]?.text || ''})`,
      `🏷️ Tags: ${tagsSummary}`,
      `👤 From: ${senderName} (${senderSection})`,
      `❤️ Hearts Sent: ${heartsCount} (Global Total: ${globalHearts})`,
      `📝 Review / Feedback:`,
      cleanMsg,
      `🕒 Sent: ${new Date().toLocaleString()}`,
    ].join('\n');

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 8000);

      const res = await fetch('https://ntfy.sh', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          topic: 'cu_gradepulse_feedback_anuj',
          title: `CU GradePulse: ${rating}/5 from ${senderName}`,
          message: payloadText,
          priority: 4,
          tags: ['heart', 'mortar_board', 'star'],
        }),
      });
      window.clearTimeout(timeoutId);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      setIsSubmitting(false);
      setSubmitted(true);

      try {
        confetti({
          particleCount: 55,
          spread: 75,
          origin: { y: 0.5 },
          colors: ['#10b981', '#06b6d4', '#f43f5e', '#fbbf24'],
        });
      } catch {
        // Ignore confetti error
      }

      closeTimerRef.current = window.setTimeout(() => {
        setSubmitted(false);
        setMessage('');
        setSelectedTags([]);
        onClose();
      }, 2800);
    } catch {
      setIsSubmitting(false);
      setSubmitError('Could not reach feedback server. Check your internet connection and retry.');
    }
  };

  const handleResetAfterSubmit = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setSubmitted(false);
    setMessage('');
    setSelectedTags([]);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-[80] overflow-y-auto bg-obsidian-950/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 animate-fadeIn"
    >
      <div
        className="relative w-full max-w-md bg-obsidian-900 border border-white/15 rounded-2xl sm:rounded-3xl shadow-[0_0_55px_rgba(244,63,94,0.22)] overflow-hidden flex flex-col my-auto max-h-[94dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Ambient Glow */}
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-72 h-36 bg-rose-500/15 blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-white/10 bg-obsidian-850/90 relative z-10 flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500/25 to-pink-600/25 border border-rose-500/40 flex items-center justify-center text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.3)] flex-shrink-0">
              <Heart className="w-4 h-4 text-rose-400 fill-rose-500" />
            </div>
            <div className="min-w-0">
              <h2 id="feedback-modal-title" className="text-sm sm:text-base font-bold text-white truncate">
                Support &amp; Send Feedback
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                BE CSE (Sem 1–8) • Direct to Anuj Kumar
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close feedback modal"
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors flex-shrink-0 touch-manipulation"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-5 space-y-3.5 overflow-y-auto overscroll-contain relative z-10">
          {submitted ? (
            <div className="py-7 text-center space-y-3 animate-fadeIn">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.35)]">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-white">
                Delivered to Anuj! ❤️
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xs mx-auto leading-relaxed">
                Thanks for sharing your {rating}/5 feedback
                {selectedTags.length > 0 ? ` (${selectedTags.length} topic${selectedTags.length > 1 ? 's' : ''})` : ''}. Every suggestion helps make CU GradePulse better!
              </p>
              <button
                type="button"
                onClick={handleResetAfterSubmit}
                className="mt-2 px-5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white border border-white/15 transition-colors"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              {/* Unified Live Hearts Hero Card */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-950/50 via-obsidian-850/90 to-purple-950/40 border border-rose-500/35 shadow-[0_0_25px_rgba(244,63,94,0.12)] space-y-3">
                {/* Live Counter Bar */}
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/30">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-[11px] font-mono font-bold text-rose-200 tabular-nums">
                      {globalHearts > 0 ? `${globalHearts.toLocaleString()} Community Hearts` : 'Syncing Hearts...'}
                    </span>
                  </div>

                  <span className="text-[11px] font-mono font-semibold text-slate-300 px-2 py-0.5 rounded-md bg-white/5 border border-white/10 tabular-nums">
                    {heartsCount > 0 ? `You: ${heartsCount} ❤️` : 'No login needed'}
                  </span>
                </div>

                {/* Big Interactive Tap-for-Heart CTA */}
                <div className="relative flex flex-col items-center justify-center pt-1">
                  {/* Floating +1 bursts */}
                  <div className="pointer-events-none absolute -top-2 inset-x-0 flex justify-center">
                    {floatingBursts.map((burst) => (
                      <span
                        key={burst.id}
                        style={{ transform: `translateX(${burst.offsetX}px)` }}
                        className="absolute text-xs font-extrabold font-mono text-rose-300 animate-bounce"
                      >
                        +1 ❤️
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleHeartClick}
                    className={`group w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-500/25 via-pink-500/25 to-purple-500/25 hover:from-rose-500/35 hover:via-pink-500/35 hover:to-purple-500/35 border border-rose-400/50 text-white font-bold text-xs sm:text-sm shadow-[0_0_20px_rgba(244,63,94,0.25)] flex items-center justify-center gap-2.5 transition-all cursor-pointer touch-manipulation active:scale-95 ${
                      heartBurst ? 'scale-[1.03] ring-2 ring-rose-400/50' : ''
                    }`}
                  >
                    <Heart
                      className={`w-5 h-5 text-rose-400 fill-rose-500 transition-transform ${
                        heartBurst ? 'scale-125' : 'group-hover:scale-110'
                      }`}
                    />
                    <span>
                      {heartsCount === 0
                        ? 'Tap to Send a Heart ❤️'
                        : heartsCount >= 10
                        ? `Mega Supporter! Tap Again (${heartsCount} ❤️)`
                        : `Send Another Heart! (${heartsCount} given)`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Feedback Form */}
              <form onSubmit={handleSubmitFeedback} className="space-y-3">
                {/* 5-Heart Rating Row */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-semibold text-slate-300">
                      Rate Your Experience
                    </label>
                    <span className={`text-[11px] font-mono font-bold ${RATING_LABELS[rating]?.color || 'text-cyan-300'}`}>
                      {rating}/5 • {RATING_LABELS[rating]?.text}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`Rate ${star} out of 5`}
                        className={`min-h-[38px] rounded-xl border flex items-center justify-center gap-1 transition-all touch-manipulation active:scale-95 ${
                          rating >= star
                            ? 'bg-rose-950/70 border-rose-500/60 text-rose-300 shadow-[0_0_10px_rgba(244,63,94,0.18)]'
                            : 'bg-obsidian-850 border-white/10 text-slate-500 hover:border-white/25'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${rating >= star ? 'fill-rose-500 text-rose-400' : 'text-slate-500'}`} />
                      </button>
                    ))}
                  </div>
                </div>

                {/* 1-Tap Quick Feedback Chips */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                    Quick Feedback (1-Tap)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_TAGS.map((tag) => {
                      const active = selectedTags.includes(tag.label);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => toggleTag(tag.label)}
                          className={`min-h-[32px] px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all touch-manipulation active:scale-95 ${
                            active
                              ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/60 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                              : 'bg-obsidian-850 text-slate-300 border-white/10 hover:border-white/25 hover:text-white'
                          }`}
                        >
                          {tag.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional / Custom Message */}
                <div>
                  <textarea
                    rows={2}
                    placeholder={
                      selectedTags.length > 0
                        ? 'Add extra details, missing subject code, or suggestion (optional)...'
                        : 'Write a quick note, bug report, or subject request (or pick a tag above)...'
                    }
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (submitError) setSubmitError(null);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-obsidian-850 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none resize-none leading-relaxed"
                  />
                </div>

                {/* Name & Batch/Sem */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Your Name (Optional)"
                    aria-label="Your Name"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-obsidian-850 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Batch / Sem / Section"
                    aria-label="Batch, Semester or Section"
                    value={studentSection}
                    onChange={(e) => {
                      setHasEditedSection(true);
                      setStudentSection(e.target.value);
                    }}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-obsidian-850 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                {submitError && (
                  <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-[11px] flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* Footer & Submit */}
                <div className="pt-1 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 min-w-0 truncate">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                    <span className="truncate">Private direct delivery</span>
                  </span>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={onClose}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 text-xs font-semibold border border-white/10 transition-colors"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting || !canSubmit}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 via-pink-600 to-purple-600 hover:from-rose-400 hover:to-pink-500 text-white font-bold text-xs shadow-[0_0_18px_rgba(244,63,94,0.35)] flex items-center justify-center gap-1.5 transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer active:scale-95 touch-manipulation"
                    >
                      {isSubmitting ? (
                        <span>Sending...</span>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Send Feedback</span>
                          <Send className="w-3 h-3" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
