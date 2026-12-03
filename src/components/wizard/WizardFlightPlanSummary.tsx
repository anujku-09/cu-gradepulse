import React from 'react';
import { motion } from 'framer-motion';
import { Award, Heart, Sparkles } from 'lucide-react';
import { BatchYear, Course, CourseResult, SemesterId } from '../../types';
import { SemesterMetaInfo } from '../../data/cseCatalog';
import { WIZARD_SLIDE_VARIANTS, isCourseEntered } from './wizardUtils';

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
  return (
    <motion.div
      key="celebration-summary"
      custom={direction}
      variants={WIZARD_SLIDE_VARIANTS}
      initial="enter"
      animate="center"
      exit="exit"
      className="glass-card rounded-2xl p-3.5 sm:p-7 border border-white/15 shadow-2xl text-center relative overflow-hidden"
    >
      <div className="absolute top-0 center w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2" />

      <div className="space-y-2 mb-6">
        <div className="inline-flex p-3 rounded-2xl bg-gradient-to-br from-emerald-500/20 via-cyan-500/20 to-indigo-500/20 border border-emerald-500/30 text-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.3)]">
          <Award className="w-8 h-8" />
        </div>
        <h2 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight">
          Your Semester {semMeta.roman} Flight Plan is Ready!
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
          All {totalCourseSteps} subjects for {currentSemester === 5 ? trackName : `${semMeta.title} (Batch '${batchYear})`} are calibrated with your marks and targets.
        </p>
      </div>

      {/* Giant SGPA Hero Card */}
      <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-br from-obsidian-900 via-obsidian-850 to-cyan-950/40 border border-cyan-500/30 shadow-[0_0_30px_rgba(6,182,212,0.2)] mb-6">
        <span className="text-xs font-mono uppercase tracking-widest text-slate-400 block mb-1">
          Projected Semester {semMeta.roman} SGPA
        </span>
        <div className="text-5xl sm:text-7xl font-extrabold font-mono text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-emerald-400 to-indigo-300">
          {liveSgpa > 0 ? liveSgpa.toFixed(2) : '0.00'}
        </div>
        <div className="mt-3 flex items-center justify-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-mono font-bold border ${
              liveSgpa >= 9.0
                ? 'bg-emerald-950 text-emerald-300 border-emerald-500/40'
                : liveSgpa >= 8.0
                ? 'bg-cyan-950 text-cyan-300 border-cyan-500/40'
                : 'bg-indigo-950 text-indigo-300 border-indigo-500/40'
            }`}
          >
            {liveSgpa >= 9.0
              ? '🌟 University Merit Class (9.0+)'
              : liveSgpa >= 8.0
              ? 'Distinction Class (8.0+)'
              : 'First Division Standing'}
          </span>
          <span className="text-xs font-mono text-slate-400">
            • {totalGradedCredits.toFixed(1)} Graded Credits
          </span>
        </div>
      </div>

      {/* Quick Course Grade Grid Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-left mb-6">
        {orderedCourses.map((c) => {
          const r = results[c.id];
          if (!r) return null;
          const entered = isCourseEntered(c, r);
          return (
            <div key={c.id} className="p-2 rounded-lg bg-obsidian-900 border border-white/5 flex flex-col justify-between">
              <span className="text-[10px] font-mono text-slate-400 truncate">{c.code}</span>
              <div className="text-xs font-bold text-white mt-1">
                {c.isExcluded ? (
                  <span className="text-rose-400">Excl</span>
                ) : !entered ? (
                  <span className="text-slate-400 font-mono text-[11px]">Pending</span>
                ) : (
                  <span className="text-cyan-300 font-mono">
                    {r.predictedGrade} ({r.gradePoint})
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Developer Motivation & Feedback Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-rose-950/40 via-purple-950/30 to-indigo-950/40 border border-rose-500/30 shadow-[0_0_20px_rgba(244,63,94,0.15)] flex flex-col sm:flex-row items-center justify-between gap-3 text-left mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.3)] flex-shrink-0">
            <Heart className="w-5 h-5 text-rose-400 fill-rose-500 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-sm font-bold text-white">Did GradePulse help you plan your semester?</h4>
              {globalHearts && globalHearts > 0 ? (
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/35 tabular-nums">
                  {globalHearts.toLocaleString()} Hearts
                </span>
              ) : null}
            </div>
            <p className="text-xs text-slate-400">Tap a quick heart or send 1-tap feedback to Anuj!</p>
          </div>
        </div>
        {onOpenFeedback && (
          <button
            type="button"
            onClick={onOpenFeedback}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-400 hover:to-pink-500 text-white font-bold text-xs shadow-[0_0_15px_rgba(244,63,94,0.3)] flex items-center gap-1.5 transition-all whitespace-nowrap active:scale-95 flex-shrink-0 cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 fill-white" />
            <span>Send Love &amp; Feedback</span>
          </button>
        )}
      </div>

      {/* Final Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <button
          type="button"
          onClick={onEnterMissionControl}
          className="w-full sm:w-auto px-8 py-3 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-violet-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-sm font-extrabold shadow-[0_0_25px_rgba(6,182,212,0.4)] flex items-center justify-center gap-2 transition-all active:scale-95 touch-manipulation cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-cyan-200" />
          <span>Enter Mission Control Dashboard 🚀</span>
        </button>
        <button
          type="button"
          onClick={() => onJumpToStep(0)}
          className="w-full sm:w-auto px-4 py-3 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 hover:text-white text-xs font-semibold border border-white/10 transition-colors"
        >
          ← Pick Another Subject
        </button>
      </div>
    </motion.div>
  );
};
