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
  const paddingClass = variant === 'wizard' ? 'pt-5 pb-6 sm:pb-6 mt-4' : 'pt-6 pb-28 sm:pb-8';

  return (
    <footer
      className={`border-t border-white/10 bg-obsidian-950/95 backdrop-blur-md ${paddingClass} text-xs text-slate-400 relative z-10 overflow-x-hidden flex-shrink-0`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left: Creator Attribution & Unofficial Simulator Disclaimer */}
        <div className="flex flex-col items-center md:items-start gap-1.5 text-center md:text-left min-w-0 max-w-full">
          <div className="flex items-center justify-center md:justify-start gap-2 flex-wrap font-sans">
            <span className="font-semibold text-slate-200 tracking-tight">
              Built by <span className="text-white font-bold">Anuj Kumar</span>
            </span>
            <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-950/60 text-cyan-300 border border-cyan-500/30 whitespace-nowrap">
              BE CSE • Batch &apos;24
            </span>
          </div>
          <p className="font-mono text-[10px] text-slate-500 leading-relaxed max-w-full break-words">
            CU GradePulse • Unofficial student simulator • Relative cutoffs may vary
          </p>
        </div>

        {/* Right: Social Glass Pills + Live Support & Feedback Trigger */}
        <div className="flex items-center justify-center flex-wrap gap-2 max-w-full">
          {CREATOR_SOCIALS.map(({ label, href, Icon, hoverClass }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Anuj Kumar on ${label}`}
              title={label}
              className={`min-w-[44px] min-h-[44px] sm:min-h-[38px] px-3 py-1.5 rounded-full bg-obsidian-900/90 border border-white/10 text-slate-300 flex items-center justify-center gap-1.5 transition-all active:scale-95 touch-manipulation font-sans text-xs font-medium ${hoverClass}`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="hidden sm:inline">{label}</span>
            </a>
          ))}

          {onOpenFeedback && (
            <button
              type="button"
              onClick={onOpenFeedback}
              className="min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-full bg-rose-950/45 hover:bg-rose-900/65 text-rose-200 border border-rose-500/35 hover:border-rose-400/60 shadow-[0_0_14px_rgba(244,63,94,0.18)] flex items-center gap-1.5 transition-all font-sans text-xs font-semibold cursor-pointer active:scale-95 touch-manipulation whitespace-nowrap"
              title="Leave a heart or feedback note for Anuj"
            >
              <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-400 animate-pulse flex-shrink-0" />
              <span className="font-mono font-bold tabular-nums">
                {globalHearts > 0 ? `${globalHearts.toLocaleString()} Hearts` : 'Send Love'}
              </span>
              <span>• Feedback</span>
            </button>
          )}
        </div>
      </div>
    </footer>
  );
};
