import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  GraduationCap,
  ChevronDown,
  ArrowRight,
  ArrowLeftRight,
  X,
  Plus,
} from 'lucide-react';
import {
  BatchYear,
  CohortTrackId,
  Course,
  CourseResult,
  SemesterId,
} from '../../types';
import { COHORT_TRACKS_INFO } from '../../data/courses';
import {
  SEMESTER_METADATA,
  SemesterMetaInfo,
  getActiveBatches,
  getDefaultBatchForSemester,
} from '../../data/cseCatalog';
import { GRADE_COLORS } from '../../utils/gradeCalculations';
import { MicroTooltip } from '../MicroTooltip';
import {
  WIZARD_SLIDE_VARIANTS,
  getBatchLabel,
  isCourseEntered,
} from './wizardUtils';

interface WizardSubjectHubProps {
  direction: number;
  orderedCourses: Course[];
  results: Record<string, CourseResult>;
  liveSgpa: number;
  configuredCoursesCount: number;
  celebrationStep: number;
  batchYear: BatchYear;
  currentSemester: SemesterId;
  currentTrackId: CohortTrackId;
  semMeta: SemesterMetaInfo;
  onChangeSemesterPrompt?: () => void;
  onSelectBatch?: (batch: BatchYear) => void;
  onSelectSemester?: (sem: SemesterId) => void;
  onSelectTrack: (trackId: CohortTrackId) => void;
  onJumpToStep: (step: number) => void;
  onSkipToDashboard: () => void;
  onOpenSwapSubject?: (course: Course) => void;
  onDeleteCourse?: (courseId: string) => void;
  onOpenAddSubject?: () => void;
}

export const WizardSubjectHub: React.FC<WizardSubjectHubProps> = ({
  direction,
  orderedCourses,
  results,
  liveSgpa,
  configuredCoursesCount,
  celebrationStep,
  batchYear,
  currentSemester,
  currentTrackId,
  semMeta,
  onChangeSemesterPrompt,
  onSelectBatch,
  onSelectSemester,
  onSelectTrack,
  onJumpToStep,
  onSkipToDashboard,
  onOpenSwapSubject,
  onDeleteCourse,
  onOpenAddSubject,
}) => {
  const [showTrackGrid, setShowTrackGrid] = useState(false);
  const currentTrack =
    COHORT_TRACKS_INFO.find((t) => t.id === currentTrackId) || COHORT_TRACKS_INFO[0];

  return (
    <motion.div
      key="step-0"
      custom={direction}
      variants={WIZARD_SLIDE_VARIANTS}
      initial="enter"
      animate="center"
      exit="exit"
      className="glass-card rounded-2xl p-3 sm:p-5 border border-white/15 shadow-2xl relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="text-center space-y-1.5 mb-4">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-cyan-950/80 text-cyan-300 border border-cyan-800/60">
            <GraduationCap className="w-3.5 h-3.5" />
            CU BE CSE • Batch &apos;{batchYear} ({getBatchLabel(batchYear)}) • {semMeta.title}
          </span>
          {onChangeSemesterPrompt && (
            <button
              type="button"
              onClick={onChangeSemesterPrompt}
              className="px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 hover:text-cyan-300 border border-white/15 transition-colors"
            >
              ← Change Sem
            </button>
          )}
        </div>
        <h2 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight">
          {semMeta.title} Quick Subject Hub
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto">
          Tap any subject to enter marks, or jump straight to Dashboard.
        </p>
      </div>

      {/* Batch Year & Semester (1–8) Selector */}
      {(onSelectBatch || onSelectSemester) && (
        <div className="mb-4 p-3 rounded-xl bg-obsidian-900/90 border border-white/10 space-y-2.5 text-left">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider font-mono">
              Pick Batch Year &amp; Semester (1–8)
            </span>

            {onSelectBatch && (
              <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-obsidian-950 border border-white/10 overflow-x-auto whitespace-nowrap flex-nowrap">
                {getActiveBatches().map((b) => {
                  const active = batchYear === b;
              
                  return (
                    <button
                      key={b}
                      type="button"
                      onClick={() => onSelectBatch(b)}
                      className={`h-8 sm:h-[30px] px-2 flex-shrink-0 rounded-lg text-[11px] font-mono font-bold transition-all touch-manipulation flex items-center gap-1 ${
                        active
                          ? 'bg-gradient-to-r from-cyan-500/25 to-indigo-500/25 text-cyan-300 border border-cyan-500/50 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      <span>'{b}</span>
                      <span className="hidden sm:inline text-[9px] opacity-75 font-normal">
                        ({getBatchLabel(b)})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {onSelectSemester && (
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              {([1, 2, 3, 4, 5, 6, 7, 8] as SemesterId[]).map((s) => {
                const active = currentSemester === s;
                const meta = SEMESTER_METADATA[s];
                const autoBatch = getDefaultBatchForSemester(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onSelectSemester(s)}
                    className={`min-h-[46px] sm:min-h-[42px] px-1 py-1.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center touch-manipulation active:scale-95 ${
                      active
                        ? 'bg-cyan-950/80 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.25)] ring-1 ring-cyan-500/40'
                        : 'bg-obsidian-850/70 border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <span className="text-[11px] font-mono font-extrabold leading-tight">
                      Sem {s}
                    </span>
                    <span className="text-[9px] font-mono text-slate-400 leading-tight mt-0.5">
                      &apos;{autoBatch} • {meta.targetCredits}Cr
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Collapsible Elective Cohort Track (Sem 5 Only) */}
      {currentSemester === 5 && (
        <div className="space-y-2 mb-4 text-left">
          <div className="p-2.5 rounded-xl bg-obsidian-900/90 border border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-base flex-shrink-0">{currentTrack.icon}</span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-cyan-300 truncate">{currentTrack.name}</span>
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-white/5 border border-white/10 text-slate-400">
                    {currentTrack.badge}
                  </span>
                  <MicroTooltip content="Select your Sem 5 section's specialization track. Core marks are preserved when switching." />
                </div>
                <span className="text-[10px] text-slate-400 block truncate">
                  {currentTrack.electiveHighlight}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowTrackGrid(!showTrackGrid)}
              className="px-2.5 py-1.5 rounded-lg bg-cyan-950/70 hover:bg-cyan-900/70 border border-cyan-500/40 text-cyan-300 text-[11px] font-mono font-semibold flex items-center gap-1 transition-all flex-shrink-0"
            >
              <span>{showTrackGrid ? 'Hide Tracks' : 'Switch Track (9)'}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showTrackGrid ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {showTrackGrid && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 animate-fadeIn">
              {COHORT_TRACKS_INFO.map((track) => {
                const isSelected = track.id === currentTrackId;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => {
                      onSelectTrack(track.id);
                      setShowTrackGrid(false);
                    }}
                    className={`p-2 sm:p-2.5 rounded-xl border text-left transition-all flex items-center gap-2 active:scale-95 touch-manipulation ${
                      isSelected
                        ? 'bg-gradient-to-r from-cyan-950/80 to-indigo-950/80 border-cyan-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.25)] ring-1 ring-cyan-500/50'
                        : 'bg-obsidian-900/80 hover:bg-obsidian-850 border-white/10 text-slate-300'
                    }`}
                  >
                    <span className="text-base sm:text-lg flex-shrink-0">{track.icon}</span>
                    <div className="min-w-0 flex-1">
                      <span
                        className={`text-[11px] sm:text-xs font-bold block leading-tight truncate ${
                          isSelected ? 'text-cyan-300' : 'text-slate-200'
                        }`}
                      >
                        {track.name}
                      </span>
                      <span className="text-[9px] text-slate-400 block truncate font-mono mt-0.5">
                        {track.badge}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Clickable Subject Selector Hub */}
      <div className="mb-4 p-3 sm:p-3.5 rounded-xl bg-obsidian-850/80 border border-cyan-500/25 text-left space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <span className="text-xs font-bold text-cyan-300">
              {currentSemester === 5
                ? `${currentTrack.name} Subjects`
                : `${semMeta.title}: ${semMeta.subtitle}`}
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/70 text-emerald-300 border border-emerald-500/30">
              {orderedCourses.length} Subjects •{' '}
              {orderedCourses
                .filter((c) => !c.isExcluded)
                .reduce((s, c) => s + c.credits, 0)
                .toFixed(1)}{' '}
              Cr
            </span>
            {liveSgpa > 0 && (
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-500/40">
                SGPA {liveSgpa.toFixed(2)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onSkipToDashboard}
            className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 hover:from-cyan-500/30 hover:to-indigo-500/30 text-cyan-200 border border-cyan-400/40 text-[11px] font-bold flex items-center gap-1 transition-all active:scale-95"
          >
            <span>Dashboard</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {/* Interactive Subject Picker Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {orderedCourses.map((c, idx) => {
            const stepNum = idx + 1;
            const res = results[c.id];
            const hasScore = isCourseEntered(c, res);
            const gradeTheme = res ? GRADE_COLORS[res.predictedGrade] : GRADE_COLORS.PENDING;

            return (
              <div
                key={c.id}
                role="button"
                tabIndex={0}
                onClick={() => onJumpToStep(stepNum)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onJumpToStep(stepNum);
                  }
                }}
                className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-all cursor-pointer touch-manipulation active:scale-[0.99] ${
                  c.isExcluded
                    ? 'bg-rose-950/20 border-rose-500/25 opacity-75 hover:opacity-100'
                    : hasScore
                    ? 'bg-cyan-950/25 border-cyan-500/40 hover:border-cyan-400/70'
                    : 'bg-obsidian-900/90 border-white/10 hover:border-cyan-500/40 hover:bg-obsidian-900'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-[10px] font-bold text-cyan-300">
                      {c.code}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      • {c.credits.toFixed(1)} Cr
                    </span>
                    {hasScore && res ? (
                      <span
                        className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${gradeTheme.bg} ${gradeTheme.text} ${gradeTheme.border}`}
                      >
                        {res.predictedGrade} ({res.totalWeightedScore.toFixed(0)})
                      </span>
                    ) : (
                      <span className="text-[9px] font-mono text-slate-400 group-hover:text-cyan-300 transition-colors">
                        Enter →
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-slate-200 truncate" title={c.name}>
                    {c.name}
                  </p>
                </div>

                <div className="flex items-center gap-1 flex-shrink-0">
                  {onOpenSwapSubject && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenSwapSubject(c);
                      }}
                      title={`Swap ${c.code}`}
                      aria-label={`Swap ${c.code} ${c.name}`}
                      className="min-w-[30px] min-h-[30px] px-2 rounded-lg bg-white/5 hover:bg-cyan-500/20 text-slate-300 hover:text-cyan-300 border border-white/10 hover:border-cyan-500/40 text-[10px] font-mono font-semibold flex items-center gap-1 transition-all touch-manipulation"
                    >
                      <ArrowLeftRight className="w-3 h-3" />
                      <span className="hidden sm:inline">Swap</span>
                    </button>
                  )}
                  {onDeleteCourse && orderedCourses.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteCourse(c.id);
                      }}
                      title={`Remove ${c.code}`}
                      aria-label={`Remove ${c.code} ${c.name}`}
                      className="min-w-[30px] min-h-[30px] flex items-center justify-center rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-white/10 hover:border-rose-500/40 transition-all touch-manipulation"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {onOpenAddSubject && (
          <button
            type="button"
            onClick={onOpenAddSubject}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-500/15 to-indigo-500/15 hover:from-cyan-500/25 hover:to-indigo-500/25 text-cyan-200 border border-dashed border-cyan-500/40 hover:border-cyan-400/60 text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.99] touch-manipulation"
          >
            <Plus className="w-4 h-4 text-cyan-400" />
            <span>Add Subject (Adjacent Sem Suggestions)</span>
          </button>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-3 border-t border-white/10">
        {configuredCoursesCount > 0 ? (
          <button
            type="button"
            onClick={() => onJumpToStep(celebrationStep)}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-cyan-300 hover:text-cyan-200 text-xs font-semibold border border-cyan-500/30 transition-colors order-2 sm:order-1 text-center"
          >
            View Summary ({configuredCoursesCount} filled)
          </button>
        ) : (
          <span className="text-[11px] font-mono text-slate-400 order-2 sm:order-1">
            Select any subject above to begin
          </span>
        )}
        <button
          type="button"
          onClick={onSkipToDashboard}
          className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-sm shadow-[0_0_20px_rgba(6,182,212,0.3)] flex items-center justify-center gap-2 transition-all order-1 sm:order-2 active:scale-95"
        >
          <span>Go to Dashboard{liveSgpa > 0 ? ` (SGPA ${liveSgpa.toFixed(2)})` : ''}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
};
