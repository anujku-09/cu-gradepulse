import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Sliders, X, Check } from 'lucide-react';
import { BatchYear, Course, CourseResult, CurveMode, SemesterId } from '../../types';
import { SemesterMetaInfo } from '../../data/cseCatalog';
import { isCourseEntered } from './wizardUtils';

interface WizardHeaderProps {
  currentStep: number;
  celebrationStep: number;
  totalCourseSteps: number;
  isSemEntryGate: boolean;
  orderedCourses: Course[];
  results: Record<string, CourseResult>;
  activeCourse: Course | null;
  liveSgpa: number;
  curveMode: CurveMode;
  currentSemester: SemesterId;
  batchYear: BatchYear;
  semMeta: SemesterMetaInfo;
  trackName: string;
  onJumpToStep: (step: number) => void;
  onCurveChange: (mode: CurveMode) => void;
  onOpenCutoffModal: () => void;
  onSkipToDashboard: () => void;
}

export const WizardHeader: React.FC<WizardHeaderProps> = ({
  currentStep,
  celebrationStep,
  totalCourseSteps,
  isSemEntryGate,
  orderedCourses,
  results,
  activeCourse,
  liveSgpa,
  curveMode,
  currentSemester,
  batchYear,
  semMeta,
  trackName,
  onJumpToStep,
  onCurveChange,
  onOpenCutoffModal,
  onSkipToDashboard,
}) => {
  const sgpaColorClass =
    liveSgpa >= 9.0
      ? 'text-emerald-400'
      : liveSgpa >= 8.0
      ? 'text-cyan-300'
      : liveSgpa >= 7.0
      ? 'text-indigo-300'
      : liveSgpa > 0
      ? 'text-amber-400'
      : 'text-slate-400';

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-1.5 sm:gap-2 flex-shrink-0 sticky top-0 sm:static z-20 bg-obsidian-950/95 sm:bg-transparent backdrop-blur-md sm:backdrop-blur-none pt-2 pb-1.5 sm:p-0">
      {/* Mobile Header (< 640px) */}
      <div className="sm:hidden flex flex-col gap-1.5 w-full bg-obsidian-900/95 px-3 py-2 rounded-2xl border border-white/10 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-cyan-500/20 via-indigo-500/20 to-violet-500/20 border border-cyan-500/30 flex items-center justify-center shadow-[0_0_10px_rgba(6,182,212,0.3)] flex-shrink-0">
              <Sparkles className="w-3 h-3 text-cyan-400" />
            </div>
            {isSemEntryGate ? (
              <span className="text-xs font-bold text-slate-100 truncate">
                Select Your Semester (1–8)
              </span>
            ) : (
              <select
                value={currentStep}
                onChange={(e) => onJumpToStep(parseInt(e.target.value, 10))}
                className="bg-obsidian-850 text-xs font-bold text-white rounded-lg px-2 py-1 border border-white/10 focus:border-cyan-400 focus:outline-none cursor-pointer min-w-0 flex-1 max-w-[210px] min-[390px]:max-w-[250px] truncate"
                title="Jump directly to any subject"
              >
                <option value={0}>🏠 Subject Hub (All Subjects)</option>
                {orderedCourses.map((c, idx) => {
                  const stepNum = idx + 1;
                  const res = results[c.id];
                  const entered = isCourseEntered(c, res);
                  const gradeBadge = entered && res?.predictedGrade ? `[${res.predictedGrade}]` : '';
                  return (
                    <option key={c.id} value={stepNum}>
                      {stepNum}. {c.code} {gradeBadge}
                    </option>
                  );
                })}
                <option value={celebrationStep}>🎉 Done: Flight Plan</option>
              </select>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <div className="flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-obsidian-850 border border-white/10">
              <span className="text-[9px] font-mono text-slate-400">SGPA:</span>
              <span className={`text-xs font-extrabold font-mono ${sgpaColorClass}`}>
                {liveSgpa > 0 ? liveSgpa.toFixed(2) : '--'}
              </span>
            </div>

            <button
              type="button"
              onClick={onSkipToDashboard}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-obsidian-800 border border-white/10 active:scale-95"
              title="Exit cards to dashboard"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="w-full bg-obsidian-950 h-1.5 rounded-full overflow-hidden border border-white/5 relative">
          <motion.div
            className="h-full bg-gradient-to-r from-cyan-500 via-indigo-500 to-violet-500"
            initial={{ width: 0 }}
            animate={{ width: `${(currentStep / celebrationStep) * 100}%` }}
            transition={{ ease: 'easeInOut', duration: 0.3 }}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 px-0.5">
          <span className="text-cyan-300 font-bold">
            {isSemEntryGate
              ? 'Step 1: Choose Semester'
              : currentStep === 0
              ? 'Subject Hub'
              : currentStep === celebrationStep
              ? 'Summary'
              : `Subject ${currentStep} of ${totalCourseSteps}`}
          </span>
          <span className="text-slate-400 truncate max-w-[160px] text-right">
            {isSemEntryGate
              ? 'All Semesters (1–8)'
              : currentStep === 0
              ? currentSemester === 5
                ? trackName
                : `${semMeta.title} • '${batchYear}`
              : currentStep === celebrationStep
              ? 'Ready'
              : activeCourse?.name}
          </span>
        </div>
      </div>

      {/* Desktop Header Bar (Single Row >= 640px) */}
      <div className="hidden sm:flex items-center justify-between gap-1.5 sm:gap-2.5 h-12 bg-obsidian-900/90 px-2.5 sm:px-4 rounded-2xl border border-white/10 shadow-lg">
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-br from-cyan-500/20 via-indigo-500/20 to-violet-500/20 border border-cyan-500/30 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.3)] flex-shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          </div>

          {isSemEntryGate ? (
            <span className="text-xs sm:text-sm font-bold text-slate-100 truncate">
              CU GradePulse • Select Your Semester (1–8)
            </span>
          ) : (
            <div className="flex items-center gap-1 min-w-0">
              <select
                value={currentStep}
                onChange={(e) => onJumpToStep(parseInt(e.target.value, 10))}
                className="bg-obsidian-850 text-xs sm:text-sm font-bold text-white rounded-lg px-2 py-1 border border-white/10 focus:border-cyan-400 focus:outline-none cursor-pointer max-w-[140px] sm:max-w-[280px] truncate"
                title="Jump directly to any subject"
              >
                <option value={0}>🏠 Subject Hub (All Subjects)</option>
                {orderedCourses.map((c, idx) => {
                  const stepNum = idx + 1;
                  const res = results[c.id];
                  const entered = isCourseEntered(c, res);
                  const gradeBadge = entered && res?.predictedGrade ? `[Grade ${res.predictedGrade}]` : '';
                  return (
                    <option key={c.id} value={stepNum}>
                      {stepNum}. {c.code} - {c.name.slice(0, 16)} {gradeBadge}
                    </option>
                  );
                })}
                <option value={celebrationStep}>🎉 Done: Flight Plan</option>
              </select>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          <div className="flex items-center gap-0.5 sm:gap-1 px-1.5 py-1 rounded-xl bg-obsidian-850 border border-white/10 text-[10px] sm:text-xs">
            <select
              value={curveMode}
              onChange={(e) => onCurveChange(e.target.value as CurveMode)}
              className="bg-transparent text-[10px] sm:text-xs text-cyan-300 font-mono focus:outline-none cursor-pointer"
              title="Cohort Cutoff Curve"
            >
              <option value="standard" className="bg-obsidian-900 text-slate-200">95+ Std</option>
              <option value="strict" className="bg-obsidian-900 text-slate-200">96+ Strict</option>
              <option value="lenient" className="bg-obsidian-900 text-slate-200">91+ Len</option>
              {curveMode === 'custom' && <option value="custom" className="bg-obsidian-900 text-slate-200">Custom</option>}
            </select>
            <button
              type="button"
              onClick={onOpenCutoffModal}
              title="Inspect & Customize Cutoff Matrix"
              className="p-0.5 rounded text-slate-400 hover:text-white"
            >
              <Sliders className="w-3 h-3 text-cyan-400" />
            </button>
          </div>

          <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-obsidian-850 border border-white/10 shadow-inner">
            <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider hidden sm:inline">SGPA:</span>
            <span className={`text-xs sm:text-sm font-extrabold font-mono ${sgpaColorClass}`}>
              {liveSgpa > 0 ? liveSgpa.toFixed(2) : '--.--'}
            </span>
          </div>

          <button
            type="button"
            onClick={onSkipToDashboard}
            className="px-2 sm:px-2.5 py-1 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-obsidian-800 hover:bg-white/10 border border-white/10 transition-colors flex items-center gap-1 shadow-sm whitespace-nowrap active:scale-95 touch-manipulation"
            title="Exit setup wizard and open full mission control dashboard"
          >
            <span className="hidden sm:inline">Dashboard</span>
            <X className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>
      </div>

      {/* Desktop Progress Bar */}
      <div className="hidden sm:block w-full max-w-4xl mx-auto bg-obsidian-900 h-1.5 rounded-full overflow-hidden border border-white/5 relative">
        <motion.div
          className="h-full bg-gradient-to-r from-cyan-500 via-indigo-500 to-violet-500"
          initial={{ width: 0 }}
          animate={{ width: `${(currentStep / celebrationStep) * 100}%` }}
          transition={{ ease: 'easeInOut', duration: 0.3 }}
        />
      </div>

      {/* Desktop Step Pills */}
      {!isSemEntryGate && (
        <div className="hidden sm:flex w-full max-w-4xl mx-auto items-center justify-center gap-1 overflow-x-auto no-scrollbar py-0.5">
          {Array.from({ length: celebrationStep + 1 }, (_, i) => {
            const isCompleted = i < currentStep;
            const isCurrent = i === currentStep;
            const course = i >= 1 && i <= totalCourseSteps ? orderedCourses[i - 1] : null;
            const res = course ? results[course.id] : null;
            const label =
              i === 0
                ? 'All Subjects'
                : i === celebrationStep
                ? 'Summary'
                : course?.code.startsWith('PE-')
                ? course.code
                : course?.code.split('-')[1] || course?.code.slice(0, 6);

            return (
              <button
                key={i}
                onClick={() => onJumpToStep(i)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono transition-all flex-shrink-0 border ${
                  isCurrent
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/60 font-bold shadow-[0_0_10px_rgba(6,182,212,0.3)] ring-1 ring-cyan-400/30'
                    : isCompleted
                    ? 'bg-obsidian-900 text-slate-300 border-white/10 hover:text-white'
                    : 'bg-obsidian-900/60 text-slate-500 border-white/5 hover:text-slate-400'
                }`}
              >
                <span>{label}</span>
                {course && isCourseEntered(course, res ?? undefined) && res?.predictedGrade && (
                  <span className={`text-[9px] font-bold ${res.isBacklog ? 'text-rose-400' : 'text-cyan-400'}`}>
                    {res.predictedGrade}
                  </span>
                )}
                {isCompleted && <Check className="w-2.5 h-2.5 text-emerald-400" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
