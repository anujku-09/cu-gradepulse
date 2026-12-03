import React from 'react';
import { Github, Heart, Instagram, Linkedin } from 'lucide-react';

interface CreatorFooterProps {
  globalHearts?: number;
  onOpenFeedback?: () => void;
  variant?: 'dashboard' | 'wizard';
}

const CREATOR_SOCIALS = [
  {
    label: 'GitHub',
    href: 'https://github.com/anujku-09',
    Icon: Github,
    hoverClass: 'hover:text-white hover:border-cyan-400/50 hover:shadow-[0_0_14px_rgba(6,182,212,0.25)]',
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/anuj-kumar09/',
    Icon: Linkedin,
    hoverClass: 'hover:text-cyan-300 hover:border-indigo-400/50 hover:shadow-[0_0_14px_rgba(99,102,241,0.28)]',
  },
  {
    label: 'Instagram',
    href: 'https://instagram.com/anujkush_',
    Icon: Instagram,
    hoverClass: 'hover:text-pink-300 hover:border-pink-400/50 hover:shadow-[0_0_14px_rgba(236,72,153,0.25)]',
  },
];

export const CreatorFooter: React.FC<CreatorFooterProps> = ({
  globalHearts = 0,
  onOpenFeedback,
  variant = 'dashboard',
}) => {
  if (variant === 'wizard') {
    return (
      <footer className="border-t border-white/10 bg-obsidian-950/90 px-3 py-2 text-[10px] text-slate-400 flex items-center justify-between gap-2 flex-shrink-0 overflow-x-hidden">
        <div className="flex items-center gap-1.5 min-w-0 truncate">
          <span className="font-semibold text-slate-300 truncate">Anuj Kumar</span>
          <span className="text-slate-600">•</span>
          <span className="font-mono text-slate-500 truncate">CU CSE • Sem 1–8</span>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          {CREATOR_SOCIALS.map(({ label, href, Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Anuj Kumar on ${label}`}
              title={label}
              className="w-7 h-7 rounded-full bg-obsidian-900 border border-white/10 text-slate-400 hover:text-cyan-300 flex items-center justify-center transition-colors"
            >
              <Icon className="w-3.5 h-3.5" />
            </a>
          ))}
          {onOpenFeedback && (
            <button
              type="button"
              onClick={onOpenFeedback}
              className="h-7 px-2.5 rounded-full bg-rose-950/50 hover:bg-rose-900/70 text-rose-200 border border-rose-500/35 flex items-center gap-1 font-mono font-bold transition-all active:scale-95 whitespace-nowrap"
            >
              <Heart className="w-3 h-3 fill-rose-500 text-rose-400 flex-shrink-0" />
              <span className="tabular-nums">{globalHearts > 0 ? globalHearts.toLocaleString() : 'Love'}</span>
            </button>
          )}
        </div>
      </footer>
    );
  }

  return (
    <footer
      className="border-t border-white/10 bg-obsidian-950/95 backdrop-blur-md pt-5 pb-28 sm:pb-7 text-xs text-slate-400 relative z-10 overflow-x-hidden flex-shrink-0"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-4">
        {/* Left: Creator Attribution & Concise Disclaimer */}
        <div className="flex flex-col items-center md:items-start gap-1 text-center md:text-left min-w-0 max-w-full">
          <div className="flex items-center justify-center md:justify-start gap-2 flex-wrap font-sans">
            <span className="font-semibold text-slate-200 tracking-tight text-xs sm:text-[13px]">
              Built by <span className="text-white font-bold">Anuj Kumar</span>
            </span>
            <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-950/60 text-cyan-300 border border-cyan-500/30 whitespace-nowrap">
              CU CSE • Sem 1–8
            </span>
          </div>
          <p className="font-mono text-[10px] text-slate-500 leading-snug max-w-full">
            Unofficial CU simulator • Relative cutoffs may vary
          </p>
        </div>

        {/* Right: Single-Row Compact Socials + Feedback */}
        <div className="flex items-center justify-center flex-nowrap gap-1.5 sm:gap-2 max-w-full">
          {CREATOR_SOCIALS.map(({ label, href, Icon, hoverClass }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Anuj Kumar on ${label}`}
              title={label}
              className={`w-9 h-9 sm:w-auto sm:h-9 sm:px-3 rounded-full bg-obsidian-900/90 border border-white/10 text-slate-300 flex items-center justify-center gap-1.5 transition-all active:scale-95 touch-manipulation font-sans text-xs font-medium flex-shrink-0 ${hoverClass}`}
            >
              <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
              <span className="hidden sm:inline">{label}</span>
            </a>
          ))}

          {onOpenFeedback && (
            <button
              type="button"
              onClick={onOpenFeedback}
              className="h-9 px-3 rounded-full bg-rose-950/45 hover:bg-rose-900/65 text-rose-200 border border-rose-500/35 hover:border-rose-400/60 shadow-[0_0_14px_rgba(244,63,94,0.18)] flex items-center gap-1.5 transition-all font-sans text-[11px] sm:text-xs font-semibold cursor-pointer active:scale-95 touch-manipulation whitespace-nowrap flex-shrink-0"
              title="Leave a heart or feedback note for Anuj"
            >
              <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-400 animate-pulse flex-shrink-0" />
              <span className="font-mono font-bold tabular-nums">
                {globalHearts > 0 ? `${globalHearts.toLocaleString()}` : 'Love'}
              </span>
              <span>• Feedback</span>
            </button>
          )}
        </div>
      </div>
    </footer>
  );
};
