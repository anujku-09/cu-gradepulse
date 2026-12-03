import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  Heart,
  Sparkles,
  ArrowRight,
  Lock,
  AlertTriangle,
  ArrowUpRight,
  ChevronLeft,
} from 'lucide-react';
import { BatchYear, Course, CourseResult, SemesterId } from '../../types';
import { SemesterMetaInfo } from '../../data/cseCatalog';
import { GRADE_COLORS, getCourseExamInsight } from '../../utils/gradeCalculations';
import { WIZARD_SLIDE_VARIANTS, getBatchLabel, isCourseEntered } from './wizardUtils';

interface WizardFlightPlanSummaryProps {
  direction: number;
  orderedCourses: Course[];
  results: Record<string, CourseResult>;
  liveSgpa: number;
  totalGradedCredits: number;
  totalCourseSteps: number;
  currentSemester: SemesterId;
  batchYear: BatchYear;
  semMeta: SemesterMetaInfo;
  trackName: string;
  globalHearts?: number;
  onOpenFeedback?: () => void;
  onEnterMissionControl: () => void;
  onJumpToStep: (step: number) => void;
}

export const WizardFlightPlanSummary: React.FC<WizardFlightPlanSummaryProps> = ({
  direction,
  orderedCourses,
  results,
  liveSgpa,
  totalGradedCredits,
  totalCourseSteps,
  currentSemester,
  batchYear,
  semMeta,
  trackName,
  globalHearts,
  onOpenFeedback,
  onEnterMissionControl,
  onJumpToStep,
}) => {
  const summaryStats = useMemo(() => {
    type TopNudge = { step: number; code: string; nextGrade: string; deltaRaw: number; sgpaBoost: number };
    type UrgentPassAlert = { step: number; code: string; possible: boolean; neededRaw: number; extMax: number };
    let enteredCount = 0;
    let lockedCount = 0;
    let backlogCount = 0;
    let topNudge: TopNudge | null = null;
    let urgentPassAlert: UrgentPassAlert | null = null;

    for (let idx = 0; idx < orderedCourses.length; idx += 1) {
      const c = orderedCourses[idx];
      const r = results[c.id];
      if (!r) continue;
      const entered = isCourseEntered(c, r);
      if (entered && !c.isExcluded) enteredCount += 1;
      if (c.lockedGrade && c.type !== 'DirectGrade') lockedCount += 1;
      if (r.isBacklog) backlogCount += 1;

      if (entered && !c.isExcluded) {
        const insight = getCourseExamInsight(c, r, totalGradedCredits);
        if (insight.passAlert && !urgentPassAlert) {
          urgentPassAlert = {
            step: idx + 1,
            code: c.code,
            possible: insight.passAlert.possible,
            neededRaw: insight.passAlert.neededRaw,
            extMax: c.externalRawMax,
          };
        }
        if (insight.nudge && (!topNudge || insight.nudge.sgpaBoost > topNudge.sgpaBoost)) {
          topNudge = {
            step: idx + 1,
            code: c.code,
            nextGrade: insight.nudge.nextGrade,
            deltaRaw: insight.nudge.deltaRaw,
            sgpaBoost: insight.nudge.sgpaBoost,
          };
        }
      }
    }

    return { enteredCount, lockedCount, backlogCount, topNudge, urgentPassAlert };
  }, [orderedCourses, results, totalGradedCredits]);

  const standingBadge =
    liveSgpa <= 0
      ? { label: 'Awaiting Marks', classes: 'bg-obsidian-850 text-slate-300 border-white/15' }
      : liveSgpa >= 9.0
      ? { label: 'Merit (9.0+)', classes: 'bg-emerald-950 text-emerald-300 border-emerald-500/40' }
      : liveSgpa >= 8.0
      ? { label: 'Distinction (8.0+)', classes: 'bg-cyan-950 text-cyan-300 border-cyan-500/40' }
      : summaryStats.backlogCount > 0
      ? { label: `${summaryStats.backlogCount} Risk`, classes: 'bg-rose-950 text-rose-300 border-rose-500/40' }
      : { label: 'Passing', classes: 'bg-indigo-950 text-indigo-300 border-indigo-500/40' };

  return (
    <motion.div
      key="celebration-summary"
      custom={direction}
      variants={WIZARD_SLIDE_VARIANTS}
      initial="enter"
      animate="center"
      exit="exit"
      className="glass-card rounded-2xl p-3 sm:p-5 border border-white/15 shadow-2xl relative overflow-hidden space-y-2.5 sm:space-y-3.5"
    >
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Compact Unified Hero Strip (Identity Left + Live SGPA & Metrics Right) */}
      <div className="p-3 sm:p-4 rounded-xl bg-gradient-to-br from-obsidian-900 via-obsidian-850 to-cyan-950/35 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 relative">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-500/35 text-emerald-400 flex items-center justify-center flex-shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-sm sm:text-lg font-extrabold text-white tracking-tight truncate">
                Semester {semMeta.roman} Flight Plan
              </h2>
              <span className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-mono font-bold border whitespace-nowrap ${standingBadge.classes}`}>
                {standingBadge.label}
              </span>
            </div>
            <p className="text-[10px] sm:text-xs text-slate-400 truncate mt-0.5">
              {currentSemester === 5
                ? trackName
                : `${semMeta.title} • Batch '${batchYear} (${getBatchLabel(batchYear)})`}
            </p>
          </div>
        </div>

        {/* Live SGPA + Mini Stats */}
        <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/[0.08] flex-shrink-0">
          <div className="flex items-baseline gap-1">
            <span className="text-2xl sm:text-4xl font-extrabold font-mono text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-emerald-400 to-indigo-300 tabular-nums">
              {liveSgpa > 0 ? liveSgpa.toFixed(2) : '--.--'}
            </span>
            <span className="text-[10px] font-mono text-slate-400">SGPA</span>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] font-mono">
            <span className="px-2 py-1 rounded-lg bg-obsidian-950/80 border border-white/10 text-slate-200 whitespace-nowrap">
              {summaryStats.enteredCount}/{totalCourseSteps} Subj
            </span>
            <span className="px-2 py-1 rounded-lg bg-obsidian-950/80 border border-white/10 text-cyan-300 font-bold whitespace-nowrap">
              {totalGradedCredits.toFixed(1)} Cr
            </span>
          </div>
        </div>
      </div>

      {/* Compact Single-Row Priority Alert / Best ROI Nudge */}
      {(summaryStats.urgentPassAlert || summaryStats.topNudge) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {summaryStats.urgentPassAlert && (
            <button
              type="button"
              onClick={() => onJumpToStep(summaryStats.urgentPassAlert!.step)}
              className="px-2.5 py-1.5 rounded-lg bg-rose-950/45 hover:bg-rose-900/50 border border-rose-500/35 text-left flex items-center justify-between gap-2 transition-all active:scale-[0.99]"
            >
              <span className="text-[10px] sm:text-[11px] font-mono text-rose-200 truncate flex items-center gap-1.5">
                <AlertTriangle className="w-3 h-3 text-rose-400 flex-shrink-0" />
                <span>
                  <strong>{summaryStats.urgentPassAlert.code}:</strong>{' '}
                  {summaryStats.urgentPassAlert.possible
                    ? `Need ${summaryStats.urgentPassAlert.neededRaw}/${summaryStats.urgentPassAlert.extMax} to pass`
                    : `Red zone (< 40 max)`}
                </span>
              </span>
              <ArrowRight className="w-3 h-3 text-rose-300 flex-shrink-0" />
            </button>
          )}

          {summaryStats.topNudge && (
            <button
              type="button"
              onClick={() => onJumpToStep(summaryStats.topNudge!.step)}
              className={`px-2.5 py-1.5 rounded-lg bg-cyan-950/35 hover:bg-cyan-900/45 border border-cyan-500/35 text-left flex items-center justify-between gap-2 transition-all active:scale-[0.99] ${
                !summaryStats.urgentPassAlert ? 'sm:col-span-2' : ''
              }`}
            >
              <span className="text-[10px] sm:text-[11px] font-mono text-cyan-200 truncate flex items-center gap-1.5">
                <ArrowUpRight className="w-3 h-3 text-cyan-400 flex-shrink-0" />
                <span>
                  <strong>{summaryStats.topNudge.code}:</strong> +{summaryStats.topNudge.deltaRaw} ext →{' '}
                  {summaryStats.topNudge.nextGrade}
                  {summaryStats.topNudge.sgpaBoost > 0
                    ? ` (+${summaryStats.topNudge.sgpaBoost.toFixed(2)} SGPA)`
                    : ''}
                </span>
              </span>
              <ArrowRight className="w-3 h-3 text-cyan-300 flex-shrink-0" />
            </button>
          )}
        </div>
      )}

      {/* Zero-Scroll Subject Grid (2 cols on mobile, 4 cols on desktop) */}
      <div className="space-y-1.5 text-left">
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-0.5">
          <span>All {totalCourseSteps} Subjects</span>
          <span>Tap any tile to edit</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
          {orderedCourses.map((c, idx) => {
            const r = results[c.id];
            if (!r) return null;
            const entered = isCourseEntered(c, r);
            const isLocked = !!c.lockedGrade && c.type !== 'DirectGrade';
            const theme = GRADE_COLORS[r.predictedGrade] || GRADE_COLORS['PENDING'];

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onJumpToStep(idx + 1)}
                className={`group p-2 rounded-xl border text-left transition-all flex flex-col justify-between gap-1 active:scale-[0.98] min-w-0 ${
                  c.isExcluded
                    ? 'bg-rose-950/15 border-rose-500/25 opacity-75'
                    : r.isBacklog
                    ? 'bg-rose-950/25 border-rose-500/40 hover:border-rose-400'
                    : entered
                    ? 'bg-obsidian-900/90 border-white/10 hover:border-cyan-500/45'
                    : 'bg-obsidian-900/60 border-white/[0.07] hover:border-cyan-500/35'
                }`}
              >
                <div className="flex items-center justify-between gap-1 min-w-0">
                  <span className="text-[10px] font-mono font-bold text-slate-300 truncate">{c.code}</span>
                  {c.isExcluded ? (
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-rose-950/60 text-rose-300 border border-rose-500/30 flex-shrink-0">
                      Excl
                    </span>
                  ) : !entered ? (
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-mono text-slate-500 bg-obsidian-850 border border-white/5 flex-shrink-0">
                      —
                    </span>
                  ) : (
                    <span
                      className={`px-1.5 py-0.2 rounded text-[10px] font-mono font-extrabold border inline-flex items-center gap-0.5 flex-shrink-0 ${theme.bg} ${theme.border} ${theme.text}`}
                    >
                      {isLocked && <Lock className="w-2 h-2" />}
                      <span>{r.predictedGrade}</span>
                    </span>
                  )}
                </div>

                <p className="text-[11px] font-semibold text-slate-200 truncate w-full" title={c.name}>
                  {c.name}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Compact Action & Feedback Footer */}
      <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onJumpToStep(0)}
            className="flex-1 sm:flex-none min-h-[38px] px-3 py-1.5 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-200 text-xs font-semibold border border-white/10 flex items-center justify-center gap-1 transition-colors active:scale-95 whitespace-nowrap"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Subject Hub</span>
          </button>

          {onOpenFeedback && (
            <button
              type="button"
              onClick={onOpenFeedback}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-950/45 hover:bg-rose-900/65 text-rose-200 border border-rose-500/35 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap"
              title="Send feedback to Anuj"
            >
              <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-400" />
              <span className="font-mono font-bold tabular-nums">
                {globalHearts && globalHearts > 0 ? globalHearts.toLocaleString() : 'Love'}
              </span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onEnterMissionControl}
          className="min-h-[42px] px-6 py-2 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-violet-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-xs sm:text-sm font-extrabold shadow-[0_0_20px_rgba(6,182,212,0.35)] flex items-center justify-center gap-2 transition-all active:scale-95 touch-manipulation cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4 text-cyan-200" />
          <span>Open Dashboard</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
};
