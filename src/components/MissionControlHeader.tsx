import React from 'react';
import {
  AlertTriangle,
  Award,
  Layers,
  ShieldCheck,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { BatchYear, SemesterCalculation, CgpaForecast, SemesterId } from '../types';
import { SEMESTER_METADATA } from '../data/cseCatalog';

interface MissionControlHeaderProps {
  calc: SemesterCalculation;
  cgpaForecast?: CgpaForecast;
  currentSemester?: SemesterId;
  batchYear?: BatchYear;
  onOpenForecaster?: () => void;
}

export const MissionControlHeader: React.FC<MissionControlHeaderProps> = ({
  calc,
  cgpaForecast,
  currentSemester = 5,
  batchYear = '24',
  onOpenForecaster,
}) => {
  const semMeta = SEMESTER_METADATA[currentSemester];
  const {
    sgpa,
    totalGradedCredits,
    totalEarnedGradePoints,
    hasBacklog,
    backlogCourses,
    totalInternalEarned,
    totalInternalMax,
    overallInternalPercentage,
  } = calc;

  const allResults = Object.values(calc.courses);
  const activeResults = allResults.filter((r) => !r.isExcluded && r.credits > 0);
  const excludedResults = allResults.filter((r) => r.isExcluded);
  const excludedCredits = excludedResults.reduce((s, r) => s + r.credits, 0);
  const scoredSubjects = activeResults.filter((r) => r.totalWeightedScore > 0).length;
  const internalSubjects = activeResults.filter((r) => r.maxInternalWeightage > 0);
  const internalsEnteredCount = internalSubjects.filter((r) => r.weightedInternalScore > 0).length;

  const isUnentered = sgpa === 0;

  let sgpaTheme = {
    color: 'text-cyan-400',
    border: 'border-cyan-500/30',
    glow: 'shadow-[0_0_28px_rgba(6,182,212,0.18)]',
    badgeBg: 'bg-cyan-950/80 text-cyan-300 border-cyan-800/60',
    badgeLabel: 'On Track',
  };

  if (hasBacklog && backlogCourses.length > 0) {
    sgpaTheme = {
      color: 'text-rose-400',
      border: 'border-rose-500/40',
      glow: 'shadow-[0_0_28px_rgba(239,68,68,0.25)]',
      badgeBg: 'bg-rose-950/80 text-rose-300 border-rose-800/60',
      badgeLabel: 'Backlog Alert',
    };
  } else if (isUnentered) {
    sgpaTheme = {
      color: 'text-slate-300',
      border: 'border-white/10',
      glow: 'shadow-none',
      badgeBg: 'bg-obsidian-850 text-slate-300 border-white/10',
      badgeLabel: 'Ready',
    };
  } else if (sgpa >= 9.0) {
    sgpaTheme = {
      color: 'text-emerald-400',
      border: 'border-emerald-500/30',
      glow: 'shadow-[0_0_28px_rgba(16,185,129,0.2)]',
      badgeBg: 'bg-emerald-950/80 text-emerald-300 border-emerald-800/60',
      badgeLabel: 'Merit 9.0+',
    };
  } else if (sgpa >= 8.0) {
    sgpaTheme = {
      color: 'text-cyan-400',
      border: 'border-cyan-500/30',
      glow: 'shadow-[0_0_28px_rgba(6,182,212,0.2)]',
      badgeBg: 'bg-cyan-950/80 text-cyan-300 border-cyan-800/60',
      badgeLabel: 'Honors 8.0+',
    };
  } else if (sgpa >= 7.0) {
    sgpaTheme = {
      color: 'text-indigo-400',
      border: 'border-indigo-500/30',
      glow: 'shadow-[0_0_28px_rgba(99,102,241,0.2)]',
      badgeBg: 'bg-indigo-950/80 text-indigo-300 border-indigo-800/60',
      badgeLabel: 'First Class',
    };
  } else if (sgpa >= 6.0) {
    sgpaTheme = {
      color: 'text-amber-400',
      border: 'border-amber-500/30',
      glow: 'shadow-[0_0_28px_rgba(245,158,11,0.2)]',
      badgeBg: 'bg-amber-950/80 text-amber-300 border-amber-800/60',
      badgeLabel: 'Second Class',
    };
  } else {
    sgpaTheme = {
      color: 'text-orange-400',
      border: 'border-orange-500/30',
      glow: 'shadow-[0_0_28px_rgba(249,115,22,0.2)]',
      badgeBg: 'bg-orange-950/80 text-orange-300 border-orange-800/60',
      badgeLabel: 'Marginal',
    };
  }

  const maxTargetCredits = Math.max(totalGradedCredits, semMeta.targetCredits);
  const creditsPct = Math.min(100, (totalGradedCredits / Math.max(1, maxTargetCredits)) * 100);

  const prevCgpa = cgpaForecast?.previousCgpa ?? 0;
  const prevCredits = cgpaForecast?.previousCredits ?? 0;
  const predictedCgpa = cgpaForecast?.predictedCgpa ?? 0;
  const cgpaDelta = cgpaForecast?.cgpaDelta ?? 0;
  const isSem1Baseline = currentSemester === 1 && prevCredits === 0;

  return (
    <section className="space-y-2.5 sm:space-y-3.5 mb-3.5 sm:mb-5">
      {/* Backlog Alert Banner */}
      {hasBacklog && backlogCourses.length > 0 && (
        <div className="rounded-xl sm:rounded-2xl bg-rose-950/40 border border-rose-500/40 px-3 sm:px-4 py-2 sm:py-3 shadow-[0_0_25px_rgba(239,68,68,0.2)] flex items-center gap-2.5 sm:gap-3">
          <div className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-rose-900/60 border border-rose-500/40 text-rose-300 flex-shrink-0">
            <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400" />
          </div>
          <div className="min-w-0">
            <h4 className="text-[11px] sm:text-xs font-bold text-rose-200 uppercase tracking-wider">
              Backlog Risk (&lt;40 total)
            </h4>
            <p className="text-[11px] sm:text-xs text-rose-300/90 truncate">
              {backlogCourses.join(', ')}
            </p>
          </div>
        </div>
      )}

      {/* MOBILE COMPACT COCKPIT (< 640px): Single unified card, zero scroll bloat */}
      <div className={`sm:hidden glass-card rounded-2xl p-3.5 relative overflow-hidden border ${sgpaTheme.border} ${sgpaTheme.glow}`}>
        <div className="grid grid-cols-2 gap-3 divide-x divide-white/10">
          {/* Left Half: Predicted SGPA */}
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-mono font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1">
                <Award className="w-3 h-3 text-cyan-400 flex-shrink-0" />
                <span>SGPA</span>
              </span>
              <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold border uppercase ${sgpaTheme.badgeBg}`}>
                {sgpaTheme.badgeLabel}
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-1">
              <span className={`text-3xl font-extrabold font-mono tracking-tight tabular-nums ${sgpaTheme.color}`}>
                {isUnentered ? '--' : sgpa.toFixed(2)}
              </span>
              <span className="text-[11px] font-mono text-slate-400">/10</span>
            </div>
            <div className="mt-1 text-[10px] font-mono text-slate-400 truncate">
              {scoredSubjects}/{activeResults.length} scored • {totalEarnedGradePoints.toFixed(1)} pts
            </div>
          </div>

          {/* Right Half: Interactive CGPA Forecaster */}
          <button
            type="button"
            onClick={onOpenForecaster}
            disabled={!onOpenForecaster}
            className="pl-3 min-w-0 text-left flex flex-col justify-between active:opacity-80 touch-manipulation"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-mono font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                <span>CGPA</span>
              </span>
              <span className="text-[9px] font-mono font-bold text-emerald-300 bg-emerald-950/80 px-1.5 py-0.5 rounded-full border border-emerald-500/35 flex items-center gap-0.5">
                <span>Plan</span>
                <ArrowUpRight className="w-2.5 h-2.5" />
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold font-mono text-white tabular-nums">
                {predictedCgpa > 0 ? predictedCgpa.toFixed(2) : '--.--'}
              </span>
              {!isSem1Baseline && sgpa > 0 && cgpaDelta !== 0 && (
                <span className={`text-[10px] font-mono font-bold ${cgpaDelta > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {cgpaDelta > 0 ? `+${cgpaDelta.toFixed(2)}` : cgpaDelta.toFixed(2)}
                </span>
              )}
            </div>
            <div className="mt-1 text-[10px] font-mono text-emerald-300/80 truncate">
              {isSem1Baseline ? `Sem I • ${totalGradedCredits.toFixed(0)} Cr` : `Prior ${prevCgpa.toFixed(2)} (${prevCredits}Cr)`}
            </div>
          </button>
        </div>

        {/* Bottom Compact Metric Strip: Credits + Weighted Internals */}
        <div className="mt-3 pt-2.5 border-t border-white/[0.08] grid grid-cols-2 gap-2 text-[10px] font-mono">
          <div className="flex items-center justify-between bg-obsidian-900/70 px-2.5 py-1.5 rounded-xl border border-white/[0.06]">
            <span className="text-slate-400 flex items-center gap-1">
              <Layers className="w-3 h-3 text-indigo-400" />
              <span>Credits</span>
            </span>
            <span className="text-white font-bold">
              {totalGradedCredits.toFixed(0)}<span className="text-slate-400 font-normal">/{maxTargetCredits.toFixed(0)}</span>
            </span>
          </div>

          <div className="flex items-center justify-between bg-obsidian-900/70 px-2.5 py-1.5 rounded-xl border border-white/[0.06]">
            <span className="text-slate-400 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              <span>Internals</span>
            </span>
            <span className="text-emerald-400 font-bold">
              {isUnentered && totalInternalEarned === 0 ? '0%' : `${overallInternalPercentage.toFixed(1)}%`}
            </span>
          </div>
        </div>
      </div>

      {/* DESKTOP & TABLET 4-CARD BENTO HUB (>= 640px) */}
      <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: Predicted SGPA */}
        <div className={`glass-card rounded-2xl p-4 relative overflow-hidden flex flex-col justify-between transition-all ${sgpaTheme.glow} ${sgpaTheme.border}`}>
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-gradient-to-br from-cyan-500/10 to-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                <span>Predicted SGPA</span>
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border tracking-wide uppercase whitespace-nowrap ${sgpaTheme.badgeBg}`}>
                {sgpaTheme.badgeLabel}
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className={`text-4xl lg:text-5xl font-extrabold font-mono tracking-tight tabular-nums ${sgpaTheme.color}`}>
                {isUnentered ? '--' : sgpa.toFixed(2)}
              </span>
              <span className="text-sm font-mono text-slate-400">/ 10.0</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-white/[0.08] flex items-center justify-between gap-2 text-[11px] text-slate-400 font-mono">
            <span>Pts: <strong className="text-slate-100">{totalEarnedGradePoints.toFixed(1)}</strong></span>
            <span>{scoredSubjects}/{activeResults.length} scored</span>
          </div>
        </div>

        {/* Card 2: Graded Credits */}
        <div className="glass-card rounded-2xl p-4 flex flex-col justify-between border-white/10">
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
                <span>Credits</span>
              </span>
              <span className="text-[10px] font-mono text-indigo-300 bg-indigo-950/60 px-1.5 py-0.5 rounded border border-indigo-800/40 whitespace-nowrap">
                S{semMeta.id} • &apos;{batchYear}
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="text-4xl font-bold font-mono text-white tabular-nums">
                {totalGradedCredits.toFixed(1)}
              </span>
              <span className="text-xs font-mono text-slate-400">/ {maxTargetCredits.toFixed(0)} Cr</span>
            </div>
            <div className="mt-2.5 w-full bg-obsidian-800 h-1.5 rounded-full overflow-hidden border border-white/5">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full transition-all duration-500"
                style={{ width: `${creditsPct}%` }}
              />
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-white/[0.08] flex items-center justify-between gap-1 text-[11px] font-mono text-slate-400">
            <span className="text-cyan-300 font-semibold">{activeResults.length}/{allResults.length} Active</span>
            <span className="truncate">
              {excludedResults.length > 0 ? `${excludedResults.length} Excl (${excludedCredits}Cr)` : 'All included'}
            </span>
          </div>
        </div>

        {/* Card 3: Weighted Internals */}
        <div className="glass-card rounded-2xl p-4 flex flex-col justify-between border-white/10">
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <span>Internals</span>
              </span>
              <span className="text-[10px] font-mono text-emerald-300/90 bg-emerald-950/50 px-1.5 py-0.5 rounded border border-emerald-500/25">
                Weighted
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-4xl font-bold font-mono text-emerald-400 tabular-nums">
                {isUnentered && totalInternalEarned === 0 ? '0.0%' : `${overallInternalPercentage.toFixed(1)}%`}
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {totalInternalEarned.toFixed(0)}/{totalInternalMax.toFixed(0)}wt
              </span>
            </div>
            <div className="mt-2.5 w-full bg-obsidian-800 h-1.5 rounded-full overflow-hidden border border-white/5">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, overallInternalPercentage)}%` }}
              />
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-white/[0.08] flex items-center justify-between gap-1 text-[11px] font-mono">
            <span className="text-slate-400">
              {internalsEnteredCount}/{internalSubjects.length} filled
            </span>
            {totalInternalEarned === 0 ? (
              <span className="text-slate-400">No marks</span>
            ) : overallInternalPercentage >= 75 ? (
              <span className="text-emerald-400 font-semibold">Strong</span>
            ) : overallInternalPercentage >= 50 ? (
              <span className="text-cyan-400 font-semibold">Balanced</span>
            ) : (
              <span className="text-amber-400 font-semibold">Push ext</span>
            )}
          </div>
        </div>

        {/* Card 4: CGPA Forecaster */}
        <button
          type="button"
          onClick={onOpenForecaster}
          disabled={!onOpenForecaster}
          className="glass-card rounded-2xl p-4 flex flex-col justify-between text-left border border-emerald-500/25 hover:border-emerald-400/55 hover:shadow-[0_0_24px_rgba(16,185,129,0.18)] transition-all active:scale-[0.99] cursor-pointer group"
        >
          <div className="w-full">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <span>CGPA Forecast</span>
              </span>
              <span className="text-[10px] font-mono font-bold text-emerald-300 bg-emerald-950/70 group-hover:bg-emerald-900/80 px-2 py-0.5 rounded-full border border-emerald-500/35 flex items-center gap-0.5 transition-colors">
                <span>Plan</span>
                <ArrowUpRight className="w-3 h-3" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-4xl font-extrabold font-mono text-white tabular-nums">
                  {predictedCgpa > 0 ? predictedCgpa.toFixed(2) : '--.--'}
                </span>
                <span className="text-xs font-mono text-slate-400">/ 10.0</span>
              </div>
              {!isSem1Baseline && sgpa > 0 && cgpaDelta !== 0 && (
                <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold flex items-center gap-0.5 border ${
                  cgpaDelta > 0
                    ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/35'
                    : 'bg-rose-950/80 text-rose-300 border-rose-500/35'
                }`}>
                  {cgpaDelta > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                  {cgpaDelta > 0 ? `+${cgpaDelta.toFixed(2)}` : cgpaDelta.toFixed(2)}
                </span>
              )}
            </div>
            <div className="mt-2 text-[11px] font-mono text-slate-400 truncate">
              {isSem1Baseline
                ? `Sem I Baseline • ${totalGradedCredits.toFixed(0)} Cr`
                : `Prior: ${prevCgpa.toFixed(2)} (${prevCredits} Cr)`}
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-white/[0.08] w-full flex items-center justify-between gap-2 text-[11px] font-mono text-emerald-300/90">
            <span>Target SGPA &amp; Sem Calc</span>
            <span className="text-slate-400 group-hover:text-emerald-300 transition-colors">Open →</span>
          </div>
        </button>
      </div>
    </section>
  );
};