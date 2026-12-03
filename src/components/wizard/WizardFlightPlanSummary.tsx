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
      ? {
          label: 'Awaiting Marks',
          classes: 'bg-obsidian-850 text-slate-300 border-white/15',
        }
      : liveSgpa >= 9.0
      ? {
          label: 'Merit Class (9.0+)',
          classes: 'bg-emerald-950 text-emerald-300 border-emerald-500/40',
        }
      : liveSgpa >= 8.0
      ? {
          label: 'Distinction (8.0+)',
          classes: 'bg-cyan-950 text-cyan-300 border-cyan-500/40',
        }
      : summaryStats.backlogCount > 0
      ? {
          label: `${summaryStats.backlogCount} Backlog Risk`,
          classes: 'bg-rose-950 text-rose-300 border-rose-500/40',
        }
      : {
          label: 'Passing Standing',
          classes: 'bg-indigo-950 text-indigo-300 border-indigo-500/40',
        };

  return (
    <motion.div
      key="celebration-summary"
      custom={direction}
      variants={WIZARD_SLIDE_VARIANTS}
      initial="enter"
      animate="center"
      exit="exit"
      className="glass-card rounded-2xl p-3.5 sm:p-6 border border-white/15 shadow-2xl relative overflow-hidden space-y-4 sm:space-y-5"
    >
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 sm:w-96 h-80 sm:h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="text-center space-y-1.5 relative">
        <div className="inline-flex p-2.5 sm:p-3 rounded-2xl bg-gradient-to-br from-emerald-500/20 via-cyan-500/20 to-indigo-500/20 border border-emerald-500/30 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.25)]">
          <Award className="w-6 h-6 sm:w-8 sm:h-8" />
        </div>
        <h2 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight">
          Semester {semMeta.roman} Flight Plan
        </h2>
        <p className="text-[11px] sm:text-sm text-slate-400 max-w-md mx-auto">
          {currentSemester === 5
            ? trackName
            : `${semMeta.title} • Batch '${batchYear} (${getBatchLabel(batchYear)})`}
        </p>
      </div>

      {/* Hero SGPA + Quick KPIs (Side-by-side on Desktop, Stacked on Mobile) */}
      <div className="p-3.5 sm:p-5 rounded-2xl bg-gradient-to-br from-obsidian-900 via-obsidian-850 to-cyan-950/35 border border-cyan-500/30 shadow-[0_0_25px_rgba(6,182,212,0.16)] grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-3.5 items-center">
        <div className="text-center md:text-left space-y-1.5">
          <span className="text-[10px] sm:text-xs font-mono uppercase tracking-widest text-slate-400 block">
            Projected SGPA
          </span>
          <div className="flex items-baseline justify-center md:justify-start gap-2.5 flex-wrap">
            <span className="text-4xl sm:text-6xl font-extrabold font-mono text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-emerald-400 to-indigo-300 tabular-nums">
              {liveSgpa > 0 ? liveSgpa.toFixed(2) : '--.--'}
            </span>
            <span className="text-xs sm:text-sm font-mono text-slate-400">/ 10.0</span>
          </div>
          <div className="flex items-center justify-center md:justify-start gap-2 flex-wrap pt-0.5">
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${standingBadge.classes}`}>
              {standingBadge.label}
            </span>
          </div>
        </div>

        {/* 3 Compact KPI Tiles */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 sm:p-2.5 rounded-xl bg-obsidian-950/75 border border-white/[0.08]">
            <span className="text-[9px] sm:text-[10px] font-mono text-slate-400 uppercase block">Subjects</span>
            <span className="text-sm sm:text-base font-extrabold font-mono text-white">
              {summaryStats.enteredCount}/{totalCourseSteps}
            </span>
          </div>
          <div className="p-2 sm:p-2.5 rounded-xl bg-obsidian-950/75 border border-white/[0.08]">
            <span className="text-[9px] sm:text-[10px] font-mono text-slate-400 uppercase block">Credits</span>
            <span className="text-sm sm:text-base font-extrabold font-mono text-cyan-300">
              {totalGradedCredits.toFixed(1)}
            </span>
          </div>
          <div className="p-2 sm:p-2.5 rounded-xl bg-obsidian-950/75 border border-white/[0.08]">
            <span className="text-[9px] sm:text-[10px] font-mono text-slate-400 uppercase block">
              {summaryStats.backlogCount > 0 ? 'Alerts' : 'Locked'}
            </span>
            <span
              className={`text-sm sm:text-base font-extrabold font-mono ${
                summaryStats.backlogCount > 0 ? 'text-rose-400' : 'text-emerald-300'
              }`}
            >
              {summaryStats.backlogCount > 0 ? summaryStats.backlogCount : summaryStats.lockedCount}
            </span>
          </div>
        </div>
      </div>

      {/* Priority Action Insights (Top Backlog Guard or Best +SGPA Jump) */}
      {(summaryStats.urgentPassAlert || summaryStats.topNudge) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {summaryStats.urgentPassAlert && (
            <button
              type="button"
              onClick={() => onJumpToStep(summaryStats.urgentPassAlert!.step)}
              className="p-2.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/45 border border-rose-500/35 text-left flex items-center justify-between gap-2 transition-all active:scale-[0.99]"
            >
              <div className="min-w-0">
                <span className="text-[10px] font-mono uppercase text-rose-300 font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  <span>Pass Floor • {summaryStats.urgentPassAlert.code}</span>
                </span>
                <span className="text-xs font-mono text-rose-100 block truncate mt-0.5">
                  {summaryStats.urgentPassAlert.possible
                    ? `Need ${summaryStats.urgentPassAlert.neededRaw}/${summaryStats.urgentPassAlert.extMax} to clear`
                    : `Red zone: Max ${summaryStats.urgentPassAlert.extMax} stays < 40`}
                </span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-rose-300 flex-shrink-0" />
            </button>
          )}

          {summaryStats.topNudge && (
            <button
              type="button"
              onClick={() => onJumpToStep(summaryStats.topNudge!.step)}
              className={`p-2.5 rounded-xl bg-cyan-950/35 hover:bg-cyan-900/45 border border-cyan-500/35 text-left flex items-center justify-between gap-2 transition-all active:scale-[0.99] ${
                !summaryStats.urgentPassAlert ? 'sm:col-span-2' : ''
              }`}
            >
              <div className="min-w-0">
                <span className="text-[10px] font-mono uppercase text-cyan-300 font-bold flex items-center gap-1">
                  <ArrowUpRight className="w-3 h-3" />
                  <span>Best ROI • {summaryStats.topNudge.code}</span>
                </span>
                <span className="text-xs font-mono text-cyan-100 block truncate mt-0.5">
                  +{summaryStats.topNudge.deltaRaw} ext → Grade {summaryStats.topNudge.nextGrade}
                  {summaryStats.topNudge.sgpaBoost > 0
                    ? ` (+${summaryStats.topNudge.sgpaBoost.toFixed(2)} SGPA)`
                    : ''}
                </span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-cyan-300 flex-shrink-0" />
            </button>
          )}
        </div>
      )}

      {/* Interactive Subject Breakdown Grid (Tap any card to edit) */}
      <div className="space-y-2 text-left">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 px-0.5">
          <span>Subject Breakdown</span>
          <span>Tap card to edit</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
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
                className={`group p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 active:scale-[0.99] ${
                  c.isExcluded
                    ? 'bg-rose-950/15 border-rose-500/25 opacity-75'
                    : r.isBacklog
                    ? 'bg-rose-950/25 border-rose-500/40 hover:border-rose-400'
                    : entered
                    ? 'bg-obsidian-900/90 border-white/10 hover:border-cyan-500/45'
                    : 'bg-obsidian-900/60 border-white/[0.07] hover:border-cyan-500/35'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400">
                    <span className="font-bold text-slate-300">{c.code}</span>
                    <span>•</span>
                    <span>{c.credits.toFixed(1)} Cr</span>
                  </div>
                  <p className="text-xs font-semibold text-slate-100 truncate mt-0.5" title={c.name}>
                    {c.name}
                  </p>
                </div>

                <div className="flex-shrink-0">
                  {c.isExcluded ? (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-rose-950/60 text-rose-300 border border-rose-500/30">
                      Excl
                    </span>
                  ) : !entered ? (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono text-slate-400 bg-obsidian-850 border border-white/10 group-hover:text-cyan-300">
                      Pending
                    </span>
                  ) : (
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-extrabold border inline-flex items-center gap-1 ${theme.bg} ${theme.border} ${theme.text}`}
                    >
                      {isLocked && <Lock className="w-2.5 h-2.5" />}
                      <span>
                        {r.predictedGrade} ({r.gradePoint})
                      </span>
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Developer Feedback Bar */}
      <div className="p-3 sm:p-3.5 rounded-xl bg-gradient-to-r from-rose-950/35 via-purple-950/25 to-indigo-950/35 border border-rose-500/25 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center flex-shrink-0">
            <Heart className="w-4 h-4 text-rose-400 fill-rose-500 animate-pulse" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-bold text-white truncate">
              Helpful for planning your semester?
            </h4>
            <p className="text-[10px] sm:text-xs text-slate-400 truncate">
              {globalHearts && globalHearts > 0
                ? `${globalHearts.toLocaleString()} students sent hearts`
                : 'Send 1-tap feedback to Anuj'}
            </p>
          </div>
        </div>
        {onOpenFeedback && (
          <button
            type="button"
            onClick={onOpenFeedback}
            className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-400 hover:to-pink-500 text-white font-bold text-xs shadow-[0_0_12px_rgba(244,63,94,0.25)] flex items-center justify-center gap-1.5 transition-all whitespace-nowrap active:scale-95 flex-shrink-0 cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 fill-white" />
            <span>Send Feedback</span>
          </button>
        )}
      </div>

      {/* Responsive Final Actions */}
      <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-2.5 pt-2 border-t border-white/10">
        <button
          type="button"
          onClick={() => onJumpToStep(0)}
          className="w-full sm:w-auto min-h-[42px] px-4 py-2.5 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-200 hover:text-white text-xs font-semibold border border-white/10 flex items-center justify-center gap-1.5 transition-colors active:scale-95"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Pick Another Subject</span>
        </button>
        <button
          type="button"
          onClick={onEnterMissionControl}
          className="w-full sm:w-auto min-h-[44px] px-7 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-violet-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-xs sm:text-sm font-extrabold shadow-[0_0_22px_rgba(6,182,212,0.35)] flex items-center justify-center gap-2 transition-all active:scale-95 touch-manipulation cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-cyan-200" />
          <span>Enter Mission Control Dashboard</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
};
