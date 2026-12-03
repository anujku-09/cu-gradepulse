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

  const totalCredits = orderedCourses
    .filter((c) => !c.isExcluded)
    .reduce((s, c) => s + c.credits, 0);

  return (
    <motion.div
      key="step-0"
      custom={direction}
      variants={WIZARD_SLIDE_VARIANTS}
      initial="enter"
      animate="center"
      exit="exit"
      className="glass-card rounded-2xl p-2.5 sm:p-4 border border-white/15 shadow-2xl relative overflow-hidden space-y-2.5 sm:space-y-3"
    >
      <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Compact Top Identity + Inline Batch/Sem Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-white/[0.08] relative">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-cyan-950/80 text-cyan-300 border border-cyan-800/60">
              <GraduationCap className="w-3 h-3" />
              <span>{semMeta.title}</span>
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/70 text-emerald-300 border border-emerald-500/30">
              {orderedCourses.length} Subj • {totalCredits.toFixed(1)} Cr
            </span>
            {liveSgpa > 0 && (
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-500/40">
                SGPA {liveSgpa.toFixed(2)}
              </span>
            )}
          </div>
          <h2 className="text-sm sm:text-lg font-extrabold text-white tracking-tight mt-1">
            {currentSemester === 5 ? `${currentTrack.name}` : semMeta.subtitle}
          </h2>
        </div>

        {/* Sleek Inline Switchers (No heavy extra grid) */}
        <div className="flex items-center gap-1.5 flex-wrap flex-shrink-0">
          {onChangeSemesterPrompt && (
            <button
              type="button"
              onClick={onChangeSemesterPrompt}
              className="px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-mono font-semibold bg-obsidian-900 hover:bg-obsidian-800 text-slate-300 hover:text-cyan-300 border border-white/10 transition-colors"
            >
              ← All Sem
            </button>
          )}
          {onSelectBatch && (
            <select
              value={batchYear}
              onChange={(e) => onSelectBatch(e.target.value)}
              aria-label="Select Batch"
              className="px-2 py-1 rounded-lg bg-obsidian-900 text-[10px] sm:text-[11px] font-mono font-bold text-indigo-300 border border-white/10 focus:border-cyan-400 outline-none cursor-pointer"
            >
              {getActiveBatches().map((b) => (
                <option key={b} value={b} className="bg-obsidian-900 text-slate-100">
                  &apos;{b} ({getBatchLabel(b)})
                </option>
              ))}
            </select>
          )}
          {onSelectSemester && (
            <select
              value={currentSemester}
              onChange={(e) => onSelectSemester(Number(e.target.value) as SemesterId)}
              aria-label="Select Semester"
              className="px-2 py-1 rounded-lg bg-obsidian-900 text-[10px] sm:text-[11px] font-mono font-bold text-cyan-300 border border-white/10 focus:border-cyan-400 outline-none cursor-pointer"
            >
              {([1, 2, 3, 4, 5, 6, 7, 8] as SemesterId[]).map((s) => (
                <option key={s} value={s} className="bg-obsidian-900 text-slate-100">
                  Sem {s} ({SEMESTER_METADATA[s].targetCredits}Cr)
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Collapsible Elective Cohort Track (Sem 5 Only) */}
      {currentSemester === 5 && (
        <div className="space-y-1.5 text-left">
          <div className="px-2.5 py-1.5 rounded-xl bg-obsidian-900/90 border border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-sm flex-shrink-0">{currentTrack.icon}</span>
              <span className="text-[11px] font-bold text-cyan-300 truncate">{currentTrack.name}</span>
              <span className="hidden sm:inline text-[10px] text-slate-400 truncate">
                • {currentTrack.electiveHighlight}
              </span>
              <MicroTooltip content="Select your Sem 5 section's specialization track. Core marks are preserved." />
            </div>

            <button
              type="button"
              onClick={() => setShowTrackGrid(!showTrackGrid)}
              className="px-2 py-1 rounded-lg bg-cyan-950/70 hover:bg-cyan-900/70 border border-cyan-500/40 text-cyan-300 text-[10px] font-mono font-semibold flex items-center gap-1 transition-all flex-shrink-0"
            >
              <span>{showTrackGrid ? 'Hide' : 'Tracks (9)'}</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${showTrackGrid ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {showTrackGrid && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 animate-fadeIn">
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
                    className={`p-2 rounded-xl border text-left transition-all flex items-center gap-2 active:scale-95 ${
                      isSelected
                        ? 'bg-gradient-to-r from-cyan-950/80 to-indigo-950/80 border-cyan-500 text-white'
                        : 'bg-obsidian-900/80 hover:bg-obsidian-850 border-white/10 text-slate-300'
                    }`}
                  >
                    <span className="text-sm flex-shrink-0">{track.icon}</span>
                    <span className={`text-[11px] font-bold truncate ${isSelected ? 'text-cyan-300' : 'text-slate-200'}`}>
                      {track.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Compact Multi-Column Subject Matrix (Zero-scroll on Mobile & Desktop) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 sm:gap-2 text-left">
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
              className={`group p-2 sm:p-2.5 rounded-xl border transition-all cursor-pointer touch-manipulation active:scale-[0.98] flex flex-col justify-between gap-1 min-w-0 ${
                c.isExcluded
                  ? 'bg-rose-950/20 border-rose-500/25 opacity-75 hover:opacity-100'
                  : hasScore
                  ? 'bg-cyan-950/25 border-cyan-500/40 hover:border-cyan-400/70'
                  : 'bg-obsidian-900/90 border-white/10 hover:border-cyan-500/40 hover:bg-obsidian-900'
              }`}
            >
              <div className="flex items-center justify-between gap-1 min-w-0">
                <span className="font-mono text-[10px] font-bold text-cyan-300 truncate">
                  {c.code}
                </span>
                {hasScore && res ? (
                  <span
                    className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border flex-shrink-0 ${gradeTheme.bg} ${gradeTheme.text} ${gradeTheme.border}`}
                  >
                    {res.predictedGrade}
                  </span>
                ) : (
                  <span className="text-[9px] font-mono text-slate-400 group-hover:text-cyan-300 flex-shrink-0">
                    Enter →
                  </span>
                )}
              </div>

              <p className="text-[11px] sm:text-xs font-semibold text-slate-200 truncate" title={c.name}>
                {c.name}
              </p>

              <div className="flex items-center justify-between gap-1 pt-0.5 border-t border-white/[0.05]">
                <span className="text-[9px] sm:text-[10px] font-mono text-slate-400">
                  {c.credits.toFixed(1)} Cr
                </span>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {onOpenSwapSubject && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenSwapSubject(c);
                      }}
                      title={`Swap ${c.code}`}
                      aria-label={`Swap ${c.code}`}
                      className="p-1 rounded bg-white/5 hover:bg-cyan-500/20 text-slate-400 hover:text-cyan-300 border border-white/10 transition-colors"
                    >
                      <ArrowLeftRight className="w-2.5 h-2.5" />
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
                      aria-label={`Remove ${c.code}`}
                      className="p-1 rounded bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-white/10 transition-colors"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Single-Row Bottom Action Bar */}
      <div className="flex items-center justify-between gap-1.5 sm:gap-2 pt-2 border-t border-white/10">
        <div className="flex items-center gap-1.5">
          {onOpenAddSubject && (
            <button
              type="button"
              onClick={onOpenAddSubject}
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-cyan-200 border border-cyan-500/35 text-[11px] font-bold flex items-center gap-1 transition-all active:scale-95 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-cyan-400" />
              <span>Add</span>
            </button>
          )}
          {configuredCoursesCount > 0 && (
            <button
              type="button"
              onClick={() => onJumpToStep(celebrationStep)}
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-200 text-[11px] font-semibold border border-white/10 transition-colors whitespace-nowrap"
            >
              Summary ({configuredCoursesCount})
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onSkipToDashboard}
          className="min-h-[38px] px-4 sm:px-5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-xs sm:text-sm shadow-[0_0_16px_rgba(6,182,212,0.3)] flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap"
        >
          <span>Dashboard{liveSgpa > 0 ? ` (${liveSgpa.toFixed(2)})` : ''}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
};
