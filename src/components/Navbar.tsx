import React from 'react';
import { 
  Sparkles, 
  Sliders, 
  TrendingUp, 
  ClipboardPaste, 
  Camera, 
  RotateCcw, 
  HelpCircle,
  ToggleLeft,
  ToggleRight,
  Gauge,
  Zap,
  Plus,
  Heart,
  Sun,
  Moon
} from 'lucide-react';
import { BatchYear, CurveMode, CohortTrackId, SemesterId } from '../types';
import { getActiveBatches } from '../data/cseCatalog';

interface NavbarProps {
  curveMode: CurveMode;
  onCurveChange: (mode: CurveMode) => void;
  currentTrackId: CohortTrackId;
  batchYear?: BatchYear;
  currentSemester?: SemesterId;
  onSelectBatch?: (batch: BatchYear) => void;
  onSelectSemester?: (sem: SemesterId) => void;
  onOpenTrackModal: () => void;
  onOpenAddCustomCourse: () => void;
  onOpenForecaster: () => void;
  onOpenPasteModal: () => void;
  onOpenExportModal: () => void;
  onOpenCutoffModal: () => void;
  onOpenCommandPalette: () => void;
  onOpenWizard?: () => void;
  onOpenFeedback?: () => void;
  globalHearts?: number;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onResetAll: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  curveMode,
  onCurveChange,
  batchYear = '24',
  currentSemester = 5,
  onSelectBatch,
  onSelectSemester,
  onOpenAddCustomCourse,
  onOpenForecaster,
  onOpenPasteModal,
  onOpenExportModal,
  onOpenCutoffModal,
  onOpenWizard,
  onOpenFeedback,
  globalHearts,
  theme = 'light',
  onToggleTheme,
  onResetAll,
}) => {
  const activeBatches = getActiveBatches();

  return (
    <header className="sticky top-0 z-[60] w-full max-w-[100vw] overflow-x-hidden border-b border-white/[0.08] bg-obsidian-950/95 backdrop-blur-xl transition-all select-none">
      {/* Unified Single Navbar: h-14 (56px) on mobile/tablet, h-16 (64px) on desktop */}
      <div className="w-full max-w-[1700px] mx-auto px-1.5 sm:px-4 lg:px-6 h-14 sm:h-16 flex items-center justify-between gap-1 sm:gap-2">
        
        {/* ============================================================== */}
        {/* LEFT: Brand Logo + Title + Cohort Section Pill                 */}
        {/* ============================================================== */}
        <div className="flex items-center gap-1 sm:gap-2 min-w-0 flex-shrink">
          {/* Logo Icon */}
          <div className="relative flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-gradient-to-br from-cyan-500/20 via-indigo-500/20 to-violet-500/20 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.25)] flex-shrink-0">
            <Gauge className="w-3 h-3 sm:w-4 sm:h-4 text-cyan-400" />
            <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
            </span>
          </div>

          {/* Title (Compact CU Pulse on < 640px mobile, full CU GradePulse on >= 640px) */}
          <div className="flex items-center gap-1 whitespace-nowrap min-w-0 flex-shrink">
            <span className="text-xs sm:text-sm md:text-base font-extrabold tracking-tight text-white">
              <span className="sm:hidden">CU&nbsp;<span className="text-cyan-400">Pulse</span></span>
              <span className="hidden sm:inline">CU&nbsp;<span className="text-cyan-400">GradePulse</span></span>
            </span>
            <span className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-semibold tracking-wider bg-cyan-950/80 text-cyan-300 border border-cyan-800/60 uppercase">
              CSE v2.4
            </span>
          </div>

          {/* Batch + Semester Selector Pill (Compact on Mobile, Interactive on all screens) */}
          {onSelectSemester && (
            <div className="flex items-center gap-0.5 px-1 sm:px-1.5 py-0.5 rounded-xl bg-obsidian-900 border border-white/10 text-[10px] sm:text-xs font-mono flex-shrink-0">
              {onSelectBatch && (
                <select
                  value={batchYear}
                  onChange={(e) => onSelectBatch(e.target.value)}
                  aria-label="Select Admission Batch"
                  title="Select Admission Batch Year"
                  className="px-1 py-0.5 rounded-md bg-indigo-950/70 hover:bg-indigo-900/70 text-indigo-300 border border-indigo-500/30 font-bold focus:outline-none cursor-pointer"
                >
                  {activeBatches.map((b) => (
                    <option key={b} value={b} className="bg-obsidian-900 text-slate-100">
                      &apos;{b}
                    </option>
                  ))}
                </select>
              )}
              <select
                value={currentSemester}
                onChange={(e) => onSelectSemester(Number(e.target.value) as SemesterId)}
                aria-label="Select BE CSE Semester"
                title="Switch BE CSE Semester (1 to 8)"
                className="bg-transparent text-cyan-300 font-bold focus:outline-none cursor-pointer px-0.5 py-0.5"
              >
                {([1, 2, 3, 4, 5, 6, 7, 8] as SemesterId[]).map((s) => (
                  <option key={s} value={s} className="bg-obsidian-900 text-slate-100">
                    S{s}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* ============================================================== */}
        {/* CENTER: Cutoff Curve Selector (Desktop >= 1024)                */}
        {/* ============================================================== */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-full bg-obsidian-900 border border-white/10 flex-shrink-0">
          {/* Curve Selector */}
          <div className="flex items-center gap-1.5 whitespace-nowrap text-xs">
            <span className="text-slate-400 text-[11px] font-mono">Cutoff Curve:</span>
            <select
              value={curveMode}
              onChange={(e) => onCurveChange(e.target.value as CurveMode)}
              className="bg-obsidian-850 border border-white/10 rounded-md text-xs text-cyan-300 px-2 py-0.5 font-mono focus:border-cyan-500 focus:outline-none cursor-pointer"
              title="Cohort Cutoff Curve Difficulty"
            >
              <option value="standard">Standard (95+)</option>
              <option value="strict">Strict (96+)</option>
              <option value="lenient">Lenient (90+)</option>
              {curveMode === 'custom' && <option value="custom">Custom</option>}
            </select>

            <button
              onClick={onOpenCutoffModal}
              title="Inspect & Customize Cutoff Matrix (A+, A, B+, etc.)"
              className="p-1 rounded text-slate-400 hover:text-white transition-colors"
            >
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
            </button>
          </div>
        </div>

        {/* ============================================================== */}
        {/* RIGHT: Action Buttons (Adaptive & Mobile-Zero-Overflow)        */}
        {/* ============================================================== */}
        <div className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0">
          
          {/* Cutoff Selector for Tablet (640px to 1023px) */}
          <div className="hidden sm:flex lg:hidden items-center gap-0.5 bg-obsidian-900 border border-white/10 rounded-lg px-1.5 py-1 text-xs">
            <select
              value={curveMode}
              onChange={(e) => onCurveChange(e.target.value as CurveMode)}
              className="bg-transparent text-xs text-cyan-300 font-mono focus:outline-none cursor-pointer"
              title="Cohort Cutoff Curve"
            >
              <option value="standard" className="bg-obsidian-900 text-slate-200">Standard</option>
              <option value="strict" className="bg-obsidian-900 text-slate-200">Strict</option>
              <option value="lenient" className="bg-obsidian-900 text-slate-200">Lenient</option>
              {curveMode === 'custom' && <option value="custom" className="bg-obsidian-900 text-slate-200">Custom</option>}
            </select>
            <button
              onClick={onOpenCutoffModal}
              className="p-0.5 text-slate-400 hover:text-white"
              title="Inspect Cutoffs"
            >
              <Sliders className="w-3 h-3 text-cyan-400" />
            </button>
          </div>

          {/* Cutoff Quick Pill for Mobile (< 640px) */}
          <button
            onClick={onOpenCutoffModal}
            className="sm:hidden flex items-center gap-1 px-1.5 py-1 rounded-lg bg-obsidian-900 border border-white/10 text-cyan-300 active:scale-95 transition-all text-xs font-mono flex-shrink-0"
            title={`Cutoff Curve: ${curveMode} (Tap to change)`}
          >
            <Sliders className="w-3 h-3 text-cyan-400 flex-shrink-0" />
            <span className="text-[10px] font-bold uppercase">
              {curveMode === 'standard' ? 'Std' : curveMode === 'strict' ? 'Str' : curveMode === 'lenient' ? 'Len' : 'Cust'}
            </span>
          </button>

          {/* Add Subject Button (Desktop / Tablet) */}
          <button
            onClick={onOpenAddCustomCourse}
            className="hidden sm:flex items-center justify-center p-1.5 sm:p-2 rounded-lg text-xs font-semibold bg-obsidian-850 hover:bg-obsidian-750 text-slate-200 border border-white/10 hover:border-cyan-500/40 transition-all flex-shrink-0"
            title="Add subject to current semester"
            aria-label="Add subject to current semester"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400" />
          </button>

          {/* Subject Hub Button (Tablet / Desktop - on < 640px mobile available in Bottom Nav) */}
          {onOpenWizard && (
            <button
              onClick={onOpenWizard}
              className="hidden sm:flex items-center justify-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-cyan-500/20 via-indigo-500/20 to-violet-500/20 hover:from-cyan-500/30 hover:to-indigo-500/30 text-cyan-300 border border-cyan-500/40 transition-all shadow-[0_0_12px_rgba(6,182,212,0.2)] active:scale-95 touch-manipulation flex-shrink-0"
              title="Open Quick Subject Hub"
            >
              <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-cyan-400 flex-shrink-0" />
              <span className="font-sans text-[11px] sm:text-xs">Cards</span>
            </button>
          )}

          {/* Smart Paste Button (Desktop / Tablet - on mobile available in Bottom Nav) */}
          <button
            onClick={onOpenPasteModal}
            className="hidden sm:flex items-center justify-center p-1.5 sm:p-2 rounded-lg text-xs font-medium bg-obsidian-850 hover:bg-obsidian-750 text-slate-200 border border-white/10 transition-all hover:border-cyan-500/40 active:scale-95 touch-manipulation flex-shrink-0"
            title="Paste raw CUIMS copied text/tables"
          >
            <ClipboardPaste className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400" />
          </button>

          {/* Cumulative CGPA Forecaster Button (Tablet / Desktop - on mobile available in Bottom Nav) */}
          <button
            onClick={onOpenForecaster}
            className="hidden md:flex items-center justify-center p-1.5 sm:p-2 rounded-lg text-xs font-medium bg-obsidian-850 hover:bg-obsidian-750 text-slate-200 border border-white/10 transition-all flex-shrink-0"
            title="Forecast Overall CGPA"
          >
            <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />
          </button>

          {/* Scorecard Snapshot Button (Desktop / Tablet - on mobile available in Bottom Nav) */}
          <button
            onClick={onOpenExportModal}
            className="hidden sm:flex items-center justify-center p-1.5 sm:p-2 rounded-lg bg-obsidian-850 hover:bg-obsidian-750 text-slate-300 border border-white/10 transition-all hover:text-white flex-shrink-0"
            title="Export Scorecard Snapshot"
          >
            <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300" />
          </button>

          {/* Support / Feedback Heart Button (All devices) */}
          {onOpenFeedback && (
            <button
              type="button"
              onClick={onOpenFeedback}
              className="flex items-center justify-center gap-1 px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-lg bg-gradient-to-r from-rose-950/60 to-pink-950/50 hover:from-rose-900/70 hover:to-pink-900/60 text-rose-200 border border-rose-500/35 hover:border-rose-400/60 transition-all text-xs font-semibold shadow-[0_0_12px_rgba(244,63,94,0.18)] active:scale-95 touch-manipulation flex-shrink-0 min-h-[28px] sm:min-h-[34px]"
              title={`Support Creator (${globalHearts && globalHearts > 0 ? `${globalHearts.toLocaleString()} Hearts Received` : 'Send Love & Feedback'})`}
            >
              <Heart className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-rose-400 fill-rose-500 animate-pulse flex-shrink-0" />
              <span className="font-mono text-[10px] sm:text-[11px] font-bold tabular-nums">
                {globalHearts && globalHearts > 0 ? globalHearts.toLocaleString() : 'Love'}
              </span>
              <span className="hidden lg:inline font-sans text-[11px] font-semibold text-rose-200/90">
                Feedback
              </span>
            </button>
          )}

          {/* Theme Switcher (Clean Daylight Light / Calm Night Slate) */}
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === 'light' ? 'Switch to Night Slate mode' : 'Switch to Clean Light mode'}
              aria-label="Toggle color theme"
              className="flex items-center justify-center p-1 sm:p-2 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 hover:text-cyan-400 border border-white/10 transition-colors active:scale-95 touch-manipulation flex-shrink-0"
            >
              {theme === 'light' ? (
                <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-500" />
              ) : (
                <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />
              )}
            </button>
          )}

          {/* Reset Marks Button (All devices) */}
          <button
            onClick={onResetAll}
            className="flex items-center justify-center p-1 sm:p-2 rounded-lg bg-obsidian-850 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 border border-white/10 transition-all active:scale-95 touch-manipulation flex-shrink-0"
            title="Reset All Marks to Zero"
          >
            <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4" />
          </button>
        </div>

      </div>
    </header>
  );
};

export default Navbar;
