import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle,
  CheckCircle2,
  Sparkles,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Edit3,
  Check,
  ArrowRight,
  ArrowUpRight,
  ArrowLeftRight,
  Zap,
  AlertTriangle,
  EyeOff,
  ClipboardPaste,
  Sliders,
  Lock,
  Unlock,
  Settings2,
  MoreHorizontal,
} from 'lucide-react';
import { Course, CourseResult, CurveMode, GradeCutoffs, GradeLevel } from '../../types';
import {
  CURVE_PRESETS,
  GRADE_COLORS,
  GRADE_POINTS,
  determineGrade,
  getCourseExamInsight,
  getExternalInputMax,
} from '../../utils/gradeCalculations';
import { CourseRegexPasteBox } from '../CourseRegexPasteBox';
import { MicroTooltip } from '../MicroTooltip';
import { GradeTargetSnapper } from '../GradeTargetSnapper';
import { CourseCutoffStudio } from '../CourseCutoffStudio';
import {
  WIZARD_SLIDE_VARIANTS,
  getCourseSchemeMeta,
  isCourseEntered,
} from './wizardUtils';

interface WizardSubjectCardProps {
  currentStep: number;
  direction: number;
  course: Course;
  result: CourseResult;
  totalGradedCredits: number;
  curveMode: CurveMode;
  globalCutoffs?: GradeCutoffs;
  celebrationStep: number;
  onUpdateExternal: (courseId: string, score: number) => void;
  onUpdateDirectGrade: (courseId: string, grade: GradeLevel) => void;
  onLockGrade?: (courseId: string, grade: GradeLevel | undefined) => void;
  onUpdateDirectInternal: (courseId: string, score: number | undefined) => void;
  onUpdateComponentMarks: (courseId: string, componentId: string, score: number) => void;
  onToggleCourseExcluded: (courseId: string) => void;
  onQuickPreset: (courseId: string, preset: 'full' | 'average' | 'reset') => void;
  onToggleAttendance: (courseId: string, full: boolean) => void;
  onOpenEditCourse?: (course: Course) => void;
  onOpenSwapSubject?: (course: Course) => void;
  onSaveCustomCutoffs?: (courseId: string, cutoffs: GradeCutoffs | undefined) => void;
  onJumpToStep: (step: number) => void;
  onEnterMissionControl: () => void;
  onOpenSubjectReport: () => void;
}

const GRADE_PILLS: GradeLevel[] = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F'];

export const WizardSubjectCard: React.FC<WizardSubjectCardProps> = ({
  currentStep,
  direction,
  course,
  result,
  totalGradedCredits,
  curveMode,
  globalCutoffs,
  celebrationStep,
  onUpdateExternal,
  onUpdateDirectGrade,
  onLockGrade,
  onUpdateDirectInternal,
  onUpdateComponentMarks,
  onToggleCourseExcluded,
  onQuickPreset,
  onToggleAttendance,
  onOpenEditCourse,
  onOpenSwapSubject,
  onSaveCustomCutoffs,
  onJumpToStep,
  onEnterMissionControl,
  onOpenSubjectReport,
}) => {
  const [showDetailedComponents, setShowDetailedComponents] = useState(false);
  const [showRegexBox, setShowRegexBox] = useState(false);
  const [showGradeUnlocker, setShowGradeUnlocker] = useState(false);
  const [showCutoffInspector, setShowCutoffInspector] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [snapFeedback, setSnapFeedback] = useState<string | null>(null);

  const isLocked = !!course.lockedGrade && course.type !== 'DirectGrade';
  const isUnentered = !isCourseEntered(course, result);

  const attendanceComp = course.components.find(
    (c) => c.category === 'Attendance' || c.name.toLowerCase().includes('attendance')
  );
  const hasFullAttendance = attendanceComp ? attendanceComp.rawObtained >= attendanceComp.rawMax : false;

  const pracEvalComp =
    course.type === 'Hybrid' || course.type === 'Practical'
      ? course.components.find(
          (c) =>
            c.category === 'PracticalEvaluation' ||
            c.name.toLowerCase().includes('practical eval') ||
            c.name.toLowerCase().includes('practical end')
        )
      : undefined;

  const { tag: schemeTag, pillStyle: schemePillStyle } = getCourseSchemeMeta(
    course,
    result.maxInternalWeightage
  );

  const activeTheme = course.isExcluded
    ? { text: 'text-slate-500', bg: 'bg-obsidian-900', border: 'border-white/10 border-dashed' }
    : isUnentered
    ? GRADE_COLORS['PENDING']
    : GRADE_COLORS[result.predictedGrade] || GRADE_COLORS['C'];

  const internalRatio =
    result.maxInternalWeightage > 0 ? result.weightedInternalScore / result.maxInternalWeightage : 0;
  const internalPercent = Math.min(100, Math.round(internalRatio * 100));
  const rawInternalComps = course.components.filter((comp) => !pracEvalComp || comp.id !== pracEvalComp.id);
  const quickSnapTiers = result.targetRequirements
    .filter((t) => (t.possible || t.alreadyAchieved) && t.grade !== 'D')
    .slice(-3);
  const activeInsight = getCourseExamInsight(course, result, totalGradedCredits);
  const externalInputMax = getExternalInputMax(course);

  return (
    <motion.div
      key={`step-${currentStep}-${course.id}`}
      custom={direction}
      variants={WIZARD_SLIDE_VARIANTS}
      initial="enter"
      animate="center"
      exit="exit"
      className={`glass-card rounded-2xl p-2.5 sm:p-4 border shadow-md relative overflow-hidden ${
        course.isExcluded
          ? 'border-white/10 opacity-85'
          : result.isBacklog
          ? 'border-rose-500/45 shadow-sm'
          : activeTheme.border
      }`}
    >
      {/* Unified Bento Header */}
      <div className="space-y-2 pb-2.5 border-b border-white/[0.08]">
        {course.isExcluded && (
          <div className="px-2.5 py-1.5 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-[11px] flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-medium truncate">
              <EyeOff className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
              <span className="truncate">Excluded from SGPA</span>
            </span>
            <button
              type="button"
              onClick={() => onToggleCourseExcluded(course.id)}
              className="text-[11px] font-bold text-cyan-400 underline hover:text-cyan-300 flex-shrink-0"
            >
              Include
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 flex-wrap">
            <span className="font-mono text-[11px] sm:text-xs font-bold text-slate-100 px-2 py-0.5 rounded-md bg-white/[0.07] border border-white/10 whitespace-nowrap">
              {course.code}
            </span>
            <span className="text-[10px] sm:text-xs font-mono text-cyan-300 font-semibold px-1.5 py-0.5 rounded-md bg-cyan-950/40 border border-cyan-800/40 whitespace-nowrap">
              {course.credits.toFixed(1)} Cr
            </span>
            <span className={`text-[9px] sm:text-[10px] font-mono uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-md border whitespace-nowrap ${schemePillStyle}`}>
              {schemeTag}
            </span>
          </div>

          <div className="flex-shrink-0">
            {course.isExcluded ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border border-rose-500/30 bg-rose-950/40 text-rose-300 whitespace-nowrap">
                Excluded
              </span>
            ) : isUnentered ? (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-mono font-medium border border-white/10 bg-obsidian-850 text-slate-400 whitespace-nowrap">
                Not entered
              </span>
            ) : (
              <div className="flex items-center gap-1.5">
                {!isLocked && (
                  <span className="text-[10px] font-mono text-slate-400 hidden sm:inline">
                    {result.totalWeightedScore.toFixed(0)}
                  </span>
                )}
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-extrabold font-mono border whitespace-nowrap flex items-center gap-1 ${activeTheme.bg} ${activeTheme.border} ${activeTheme.text}`}>
                  {isLocked && <Lock className="w-2.5 h-2.5" />}
                  <span>
                    {result.predictedGrade} ({result.gradePoint})
                  </span>
                </span>
              </div>
            )}
          </div>
        </div>

        <h3 className="font-bold text-slate-100 text-sm sm:text-lg leading-snug">{course.name}</h3>

        {/* Clean 3-Action Toolbar (Paste, +Att, Manage) */}
        <div className="p-1 rounded-xl bg-obsidian-950/60 border border-white/[0.08] flex items-center justify-between gap-1.5 text-[10px] sm:text-[11px] font-mono">
          <div className="flex items-center gap-1 min-w-0">
            {course.type !== 'DirectGrade' && !course.manualScoreEntry && (
              <button
                type="button"
                onClick={() => setShowRegexBox(!showRegexBox)}
                title="Paste copied marks from CUIMS"
                className={`px-2.5 py-1 rounded-lg border transition-colors flex items-center gap-1 font-semibold whitespace-nowrap ${
                  showRegexBox
                    ? 'bg-cyan-950 text-cyan-300 border-cyan-500/40'
                    : 'bg-obsidian-850 text-cyan-400 border-white/10 hover:border-cyan-500/40'
                }`}
              >
                <ClipboardPaste className="w-3 h-3" />
                <span>Paste Marks</span>
              </button>
            )}

            {attendanceComp && course.type !== 'DirectGrade' && !course.manualScoreEntry && (
              <button
                type="button"
                onClick={() => onToggleAttendance(course.id, !hasFullAttendance)}
                title={`Claim full attendance (+${attendanceComp.rawMax})`}
                className={`px-2 py-1 rounded-lg border transition-colors flex items-center gap-1 font-semibold whitespace-nowrap ${
                  hasFullAttendance
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-500/40'
                    : 'bg-obsidian-850 text-slate-300 border-white/10 hover:text-emerald-400'
                }`}
              >
                <Check className="w-3 h-3" />
                <span>{hasFullAttendance ? `+${attendanceComp.rawMax} Att` : '+Att'}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowMoreMenu((prev) => !prev)}
            title="Swap subject, edit credits/scheme, or exclude from SGPA"
            className={`px-2 py-1 rounded-lg border transition-colors flex items-center gap-1 font-semibold whitespace-nowrap flex-shrink-0 ${
              showMoreMenu || course.isExcluded
                ? 'bg-cyan-950 text-cyan-300 border-cyan-500/40'
                : 'bg-obsidian-850 text-slate-300 border-white/10 hover:text-white'
            }`}
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
            <span>{course.isExcluded ? 'Excluded' : 'Manage'}</span>
          </button>
        </div>

        {/* Progressive Utility Drawer (Swap, Edit Info, Exclude) */}
        {showMoreMenu && (
          <div className="p-1.5 rounded-xl bg-obsidian-950/75 border border-white/10 flex items-center justify-between gap-1 text-[10px] font-mono animate-fadeIn">
            {onOpenSwapSubject && (
              <button
                type="button"
                onClick={() => {
                  onOpenSwapSubject(course);
                  setShowMoreMenu(false);
                }}
                className="flex-1 px-2 py-1 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-slate-200 border border-white/10 flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3 h-3 text-cyan-400" />
                <span>Swap</span>
              </button>
            )}

            {onOpenEditCourse && (
              <button
                type="button"
                onClick={() => {
                  onOpenEditCourse(course);
                  setShowMoreMenu(false);
                }}
                className="flex-1 px-2 py-1 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-slate-200 border border-white/10 flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
              >
                <Settings2 className="w-3 h-3 text-indigo-400" />
                <span>Edit Info</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleCourseExcluded(course.id)}
              className={`flex-1 px-2 py-1 rounded-lg border flex items-center justify-center gap-1 font-semibold transition-colors whitespace-nowrap ${
                course.isExcluded
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-500/35'
                  : 'bg-rose-950/60 text-rose-300 border-rose-500/30'
              }`}
            >
              {course.isExcluded ? <Check className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              <span>{course.isExcluded ? 'Include' : 'Exclude'}</span>
            </button>
          </div>
        )}

        {/* Always-Visible Calm Guess-Grade Strip */}
        {!course.isExcluded && course.type !== 'DirectGrade' && onLockGrade && (
          <div
            className={`p-1.5 rounded-xl border space-y-1 transition-colors ${
              isLocked ? 'bg-cyan-950/35 border-cyan-500/35' : 'bg-obsidian-950/50 border-white/[0.08]'
            }`}
          >
            <div className="flex items-center justify-between px-0.5 text-[9px] sm:text-[10px] font-mono">
              <span className={`flex items-center gap-1 font-semibold ${isLocked ? 'text-cyan-300' : 'text-slate-400'}`}>
                <Lock className="w-2.5 h-2.5" />
                <span>
                  {isLocked
                    ? `Guessed: ${course.lockedGrade} (${result.gradePoint} GP)`
                    : 'Guess Grade (Fast Preview)'}
                </span>
              </span>
              {isLocked ? (
                <button
                  type="button"
                  onClick={() => onLockGrade(course.id, undefined)}
                  className="text-amber-400 hover:text-amber-300 font-bold flex items-center gap-0.5"
                >
                  <Unlock className="w-2.5 h-2.5" />
                  <span>Reset</span>
                </button>
              ) : (
                <span className="text-slate-500">Tap to preview SGPA</span>
              )}
            </div>
            <div className="grid grid-cols-8 gap-1">
              {GRADE_PILLS.map((g) => {
                const active = course.lockedGrade === g;
                const gTheme = GRADE_COLORS[g];
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onLockGrade(course.id, active ? undefined : g)}
                    className={`py-1 rounded-md text-[10px] font-mono font-bold border transition-all active:scale-95 ${
                      active
                        ? `${gTheme.bg} ${gTheme.border} ${gTheme.text} ring-1 ring-cyan-400/50`
                        : 'bg-obsidian-850 text-slate-400 border-white/10 hover:border-cyan-500/40 hover:text-slate-200'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Main Content Columns */}
      <div
        className={`my-2.5 ${
          course.type !== 'DirectGrade' ? 'grid grid-cols-1 md:grid-cols-2 gap-3 items-start' : 'space-y-3'
        }`}
      >
        {/* Internal Box */}
        {course.type !== 'DirectGrade' && (
          <div className="p-2.5 sm:p-3 rounded-xl bg-obsidian-850/80 border border-white/10 space-y-2">
            {showRegexBox && !course.manualScoreEntry && (
              <CourseRegexPasteBox
                course={course}
                onApplyMarks={(updates) => {
                  onUpdateDirectInternal(course.id, undefined);
                  for (const u of updates) {
                    onUpdateComponentMarks(course.id, u.componentId, u.rawObtained);
                  }
                  setShowRegexBox(false);
                }}
                onClose={() => setShowRegexBox(false)}
                isCompact={true}
              />
            )}

            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <Edit3 className="w-3 h-3 text-cyan-400 flex-shrink-0" />
                  <span className="text-xs font-semibold text-slate-200 truncate">
                    {course.manualScoreEntry ? 'Manual Internal Total' : course.directInternalOverride !== undefined ? 'Direct Internal' : 'Weighted Internal'}
                  </span>
                  {result.weightedInternalScore > 0 && (
                    <span className="text-[10px] font-mono text-cyan-400 font-bold">{internalPercent}%</span>
                  )}
                </div>
                <div className="mt-1.5 w-full max-w-[160px] h-1 rounded-full bg-obsidian-950 overflow-hidden border border-white/5">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-300"
                    style={{ width: `${internalPercent}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-1 font-mono flex-shrink-0">
                <input
                  type="number"
                  min="0"
                  max={result.maxInternalWeightage}
                  step="0.5"
                  inputMode="decimal"
                  value={
                    result.weightedInternalScore === 0 &&
                    course.directInternalOverride === undefined &&
                    course.components.every((c) => c.rawObtained === 0)
                      ? ''
                      : result.weightedInternalScore
                  }
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === '') {
                      onUpdateDirectInternal(course.id, undefined);
                    } else {
                      const val = parseFloat(raw);
                      onUpdateDirectInternal(course.id, isNaN(val) ? 0 : val);
                    }
                  }}
                  placeholder="0.0"
                  className="w-16 px-2 py-1 rounded-lg text-center num-input text-sm font-bold text-cyan-300 bg-obsidian-950/90 border border-cyan-500/30 focus:border-cyan-400 outline-none min-h-[34px]"
                />
                <span className="text-slate-400 text-[11px] whitespace-nowrap">
                  / {Math.round(result.maxInternalWeightage)}
                </span>
              </div>
            </div>

            {pracEvalComp && !course.manualScoreEntry && (
              <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-purple-300 truncate">Ext Practical</span>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-purple-950/80 text-purple-300 border border-purple-500/30 flex-shrink-0">
                      {pracEvalComp.weightage}wt
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 block truncate">{pracEvalComp.name}</span>
                </div>

                <div className="flex items-center gap-1 font-mono flex-shrink-0">
                  <input
                    type="number"
                    min="0"
                    max={pracEvalComp.rawMax}
                    step="0.5"
                    inputMode="decimal"
                    value={pracEvalComp.rawObtained === 0 ? '' : pracEvalComp.rawObtained}
                    onChange={(e) => {
                      onUpdateDirectInternal(course.id, undefined);
                      const raw = e.target.value;
                      onUpdateComponentMarks(course.id, pracEvalComp.id, raw === '' ? 0 : parseFloat(raw) || 0);
                    }}
                    placeholder="0"
                    className="w-14 px-1.5 py-1 rounded-lg text-center num-input text-xs font-bold text-purple-300 bg-obsidian-950/90 border border-purple-500/35 focus:border-purple-400 outline-none min-h-[32px]"
                  />
                  <span className="text-slate-400 text-[11px] whitespace-nowrap">/ {pracEvalComp.rawMax}</span>
                </div>
              </div>
            )}

            {!course.manualScoreEntry && rawInternalComps.length > 0 && (
              <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowDetailedComponents(!showDetailedComponents)}
                  className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold transition-colors flex items-center gap-1"
                >
                  {showDetailedComponents ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                  <span>Raw Marks ({rawInternalComps.length})</span>
                </button>

                <div className="flex items-center gap-1 text-[10px] font-mono">
                  <button
                    type="button"
                    onClick={() => onQuickPreset(course.id, 'average')}
                    className="px-1.5 py-0.5 rounded bg-obsidian-900 hover:bg-obsidian-800 text-slate-300 border border-white/10 transition-colors"
                  >
                    75%
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickPreset(course.id, 'full')}
                    className="px-1.5 py-0.5 rounded bg-obsidian-900 hover:bg-obsidian-800 text-emerald-300 border border-white/10 transition-colors"
                  >
                    Max
                  </button>
                </div>
              </div>
            )}

            {!course.manualScoreEntry && showDetailedComponents && (
              <div className="pt-1 grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-1 animate-fadeIn">
                {rawInternalComps.map((comp) => {
                  const isAtt = comp.category === 'Attendance' || comp.name.toLowerCase().includes('attendance');
                  return (
                    <div
                      key={comp.id}
                      className="px-2.5 py-1.5 rounded-lg bg-obsidian-900 border border-white/5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="text-slate-200 font-medium block truncate text-[11px]" title={comp.name}>
                          {comp.name}
                        </span>
                        <span className="text-[9px] font-mono text-slate-500">Wt: {comp.weightage}</span>
                      </div>

                      {isAtt ? (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateDirectInternal(course.id, undefined);
                            const isFull = comp.rawObtained >= comp.rawMax;
                            onUpdateComponentMarks(course.id, comp.id, isFull ? 0 : comp.rawMax);
                          }}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border transition-all flex-shrink-0 ${
                            comp.rawObtained >= comp.rawMax
                              ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50'
                              : 'bg-obsidian-800 text-slate-400 border-white/10'
                          }`}
                        >
                          {comp.rawObtained >= comp.rawMax ? `✓ ${comp.rawMax}` : `0/${comp.rawMax}`}
                        </button>
                      ) : (
                        <div className="flex items-center gap-1 flex-shrink-0 font-mono">
                          <input
                            type="number"
                            min="0"
                            max={comp.rawMax}
                            step="0.5"
                            inputMode="decimal"
                            value={comp.rawObtained === 0 ? '' : comp.rawObtained}
                            onChange={(e) => {
                              onUpdateDirectInternal(course.id, undefined);
                              const raw = e.target.value;
                              onUpdateComponentMarks(course.id, comp.id, raw === '' ? 0 : parseFloat(raw) || 0);
                            }}
                            placeholder="0"
                            className="w-12 px-1 py-0.5 rounded text-center num-input text-xs font-bold text-slate-100 bg-obsidian-950 border border-white/10"
                          />
                          <span className="text-[10px] text-slate-400">/{comp.rawMax}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Group B Direct Grade Selector */}
        {course.type === 'DirectGrade' && (
          <div className="p-4 rounded-xl bg-obsidian-850/80 border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <span>Expected Letter Grade ({course.code})</span>
                <MicroTooltip content="Direct Grade: For NPTEL MOOCs or pass/direct-evaluation courses, select your anticipated letter grade directly." />
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {GRADE_PILLS.map((g) => {
                const isSelected = (course.directGrade || 'A') === g;
                const gTheme = GRADE_COLORS[g];
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onUpdateDirectGrade(course.id, g)}
                    className={`py-2.5 rounded-xl text-sm font-mono font-bold border transition-all ${
                      isSelected
                        ? `${gTheme.bg} ${gTheme.border} ${gTheme.text} ${gTheme.glow} ring-2 ring-cyan-400/40 scale-105`
                        : 'bg-obsidian-900 text-slate-400 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div>{g}</div>
                    <div className="text-[10px] font-normal opacity-70">[{GRADE_POINTS[g]} GP]</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* External Target + Snap + Insights Box */}
        {course.type !== 'DirectGrade' && (
          course.type === 'ContinuousEvaluation' || externalInputMax === 0 ? (
            <div className="p-3 rounded-xl bg-emerald-950/25 border border-emerald-500/25 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-emerald-300 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>100% Continuous Internal</span>
                </span>
                <span className="text-[10px] font-mono text-slate-400">No External</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Course grade is calculated 100% from internal project milestones, lab records, and viva.
              </p>
            </div>
          ) : (
            <div className="p-2.5 sm:p-3 rounded-xl bg-obsidian-850/80 border border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-semibold text-slate-200 flex items-center gap-1.5 min-w-0">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
                  <span className="truncate">
                    {course.type === 'Practical' ? 'External Practical / Viva' : 'External Theory'}
                  </span>
                </span>
                <div className="flex items-center gap-1 font-mono flex-shrink-0">
                  <input
                    type="number"
                    min="0"
                    max={externalInputMax}
                    step="0.5"
                    inputMode="decimal"
                    value={course.externalTargetScore === 0 ? '' : course.externalTargetScore}
                    onChange={(e) => {
                      const raw = e.target.value;
                      onUpdateExternal(course.id, raw === '' ? 0 : parseFloat(raw) || 0);
                    }}
                    placeholder="0"
                    className="w-14 px-1.5 py-1 rounded-lg text-center num-input text-xs font-bold text-indigo-300 bg-obsidian-950/90 border border-indigo-500/30 focus:border-indigo-400 outline-none min-h-[32px]"
                  />
                  <span className="text-slate-400 text-[11px]">/ {externalInputMax}{course.manualScoreEntry ? ' wt' : ''}</span>
                </div>
              </div>

              <input
                type="range"
                min="0"
                max={externalInputMax}
                step="0.5"
                value={course.externalTargetScore}
                onChange={(e) => onUpdateExternal(course.id, parseFloat(e.target.value) || 0)}
                className="w-full h-2 bg-obsidian-800 rounded-lg slider-tactile appearance-none border border-white/10 cursor-pointer"
                style={{ touchAction: 'pan-y' }}
              />

              {quickSnapTiers.length > 0 && (
                <div className="flex items-center justify-between gap-1.5 pt-0.5">
                  <span className="text-[10px] font-mono text-slate-500 flex items-center gap-0.5 flex-shrink-0">
                    <Zap className="w-2.5 h-2.5 text-cyan-400" />
                    <span>Snap:</span>
                  </span>
                  <div className="flex items-center gap-1 flex-wrap justify-end">
                    {quickSnapTiers.map((t) => {
                      const active = result.predictedGrade === t.grade && !isUnentered;
                      return (
                        <button
                          key={t.grade}
                          type="button"
                          onClick={() => onUpdateExternal(course.id, t.alreadyAchieved ? 0 : t.requiredExternalRaw)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border transition-all active:scale-95 ${
                            active
                              ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/60'
                              : 'bg-obsidian-900 text-slate-300 border-white/10 hover:border-cyan-500/40 hover:text-cyan-300'
                          }`}
                        >
                          {t.grade} {t.alreadyAchieved ? '✓' : t.requiredExternalRaw}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {!activeInsight.passAlert &&
              !activeInsight.nudge &&
              !activeInsight.ceiling &&
              !activeInsight.isTopTier ? (
                <div className="text-[10px] font-mono text-slate-400 flex items-center justify-between gap-2">
                  <span className="truncate">
                    {isUnentered ? 'Enter internals or slide to simulate' : 'Enter internal marks to unlock targets'}
                  </span>
                  <span className="text-slate-500 flex-shrink-0">{course.externalName.split('/')[0].trim()}</span>
                </div>
              ) : (
                <div className="space-y-1 pt-0.5">
                  {activeInsight.passAlert &&
                    (activeInsight.passAlert.possible ? (
                      <button
                        type="button"
                        onClick={() => onUpdateExternal(course.id, activeInsight.passAlert!.neededRaw)}
                        className={`w-full px-2 py-1 rounded-lg border text-[10px] font-mono font-semibold flex items-center justify-between gap-1.5 transition-all active:scale-[0.99] ${
                          activeInsight.passAlert.urgent
                            ? 'bg-rose-950/50 border-rose-500/40 text-rose-200 hover:bg-rose-900/50'
                            : 'bg-amber-950/40 border-amber-500/35 text-amber-200 hover:bg-amber-900/40'
                        }`}
                      >
                        <span className="flex items-center gap-1 truncate">
                          <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                          <span>
                            Need {activeInsight.passAlert.neededRaw}/{externalInputMax}{course.manualScoreEntry ? ' wt' : ''} to pass
                          </span>
                        </span>
                        <span className="text-[9px] uppercase opacity-80 flex-shrink-0">Tap</span>
                      </button>
                    ) : (
                      <div className="w-full px-2 py-1 rounded-lg bg-rose-950/60 border border-rose-500/45 text-rose-200 text-[10px] font-mono font-semibold flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 text-rose-400 flex-shrink-0" />
                        <span>
                          Red zone: Even {externalInputMax}/{externalInputMax} stays &lt; 40
                        </span>
                      </div>
                    ))}

                  {activeInsight.nudge && (
                    <button
                      type="button"
                      onClick={() => onUpdateExternal(course.id, activeInsight.nudge!.requiredExternalRaw)}
                      className="w-full px-2 py-1 rounded-lg bg-cyan-950/40 hover:bg-cyan-900/45 border border-cyan-500/30 text-[10px] font-mono text-cyan-200 flex items-center justify-between gap-1.5 transition-all active:scale-[0.99]"
                    >
                      <span className="flex items-center gap-1 truncate">
                        <ArrowUpRight className="w-3 h-3 text-cyan-400 flex-shrink-0" />
                        <span>
                          +{activeInsight.nudge.deltaRaw} ext → <strong>{activeInsight.nudge.nextGrade}</strong>
                        </span>
                      </span>
                      {activeInsight.nudge.sgpaBoost > 0 && (
                        <span className="text-emerald-300 font-bold flex-shrink-0">
                          +{activeInsight.nudge.sgpaBoost.toFixed(2)} SGPA
                        </span>
                      )}
                    </button>
                  )}

                  {activeInsight.ceiling && (
                    <div className="w-full px-2 py-1 rounded-lg bg-amber-950/35 border border-amber-500/30 text-[10px] font-mono text-amber-200 flex items-center gap-1 truncate">
                      <span>
                        Max {activeInsight.ceiling.maxGrade} • Even {externalInputMax}/{externalInputMax}{' '}
                        stays {activeInsight.ceiling.maxGrade}
                      </span>
                    </div>
                  )}

                  {activeInsight.isTopTier && (
                    <div className="w-full px-2 py-1 rounded-lg bg-emerald-950/35 border border-emerald-500/30 text-[10px] font-mono text-emerald-300 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                      <span>Top A+ tier reached ({result.gradeCutoffs['A+']}+)</span>
                    </div>
                  )}
                </div>
              )}

              {snapFeedback && (
                <div className="p-2 rounded-lg bg-cyan-950/80 border border-cyan-400/50 text-cyan-200 text-xs font-mono flex items-center gap-2 animate-fadeIn">
                  <Check className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                  <span className="truncate">{snapFeedback}</span>
                </div>
              )}

              <div className="pt-2 border-t border-white/5 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowGradeUnlocker(!showGradeUnlocker)}
                  className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border text-[11px] font-mono font-semibold flex items-center justify-between gap-1 transition-all touch-manipulation ${
                    showGradeUnlocker
                      ? 'bg-cyan-950/70 text-cyan-300 border-cyan-500/50'
                      : 'bg-obsidian-900/70 hover:bg-obsidian-800 text-slate-300 border-white/10'
                  }`}
                >
                  <span className="flex items-center gap-1 truncate">
                    <Sparkles className="w-3 h-3 text-cyan-400 flex-shrink-0" />
                    <span className="truncate">
                      Targets (Max{' '}
                      {determineGrade(
                        Math.min(100, result.weightedInternalScore + result.maxExternalWeightage),
                        result.gradeCutoffs
                      )}
                      )
                    </span>
                  </span>
                  <span className="text-[10px] text-cyan-400 flex-shrink-0">{showGradeUnlocker ? '▲' : '▼'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowCutoffInspector(!showCutoffInspector)}
                  className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border text-[11px] font-mono font-semibold flex items-center justify-between gap-1 transition-all touch-manipulation ${
                    showCutoffInspector
                      ? 'bg-indigo-950/70 text-indigo-300 border-indigo-500/50'
                      : 'bg-obsidian-900/70 hover:bg-obsidian-800 text-slate-300 border-white/10'
                  }`}
                >
                  <span className="flex items-center gap-1 truncate">
                    <Sliders className="w-3 h-3 text-indigo-400 flex-shrink-0" />
                    <span className="truncate">Cutoffs ({course.customCutoffs ? 'Custom' : curveMode})</span>
                  </span>
                  <span className="text-[10px] text-indigo-400 flex-shrink-0">{showCutoffInspector ? '▲' : '▼'}</span>
                </button>
              </div>
            </div>
          )
        )}
      </div>

      {/* Expandable Drawers */}
      {course.type !== 'DirectGrade' && externalInputMax > 0 && showGradeUnlocker && (
        <div className="mb-2.5 p-3 rounded-xl bg-obsidian-900/90 border border-cyan-500/25 space-y-2 animate-fadeIn">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Grade Target Snapper</span>
            </span>
            <button
              type="button"
              onClick={() => setShowGradeUnlocker(false)}
              className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300"
            >
              Hide ▲
            </button>
          </div>
          <GradeTargetSnapper
            course={course}
            result={result}
            onUpdateExternal={onUpdateExternal}
            onSnapFeedback={(msg) => {
              setSnapFeedback(msg);
              setTimeout(() => setSnapFeedback(null), 2500);
            }}
            compact
          />
        </div>
      )}

      {course.type !== 'DirectGrade' && externalInputMax > 0 && showCutoffInspector && (
        <div className="mb-2.5 p-3 rounded-xl bg-obsidian-900/95 border border-indigo-500/25 space-y-2 animate-fadeIn">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-indigo-400" />
              <span>Cutoff Studio ({course.code})</span>
            </span>
            <button
              type="button"
              onClick={() => setShowCutoffInspector(false)}
              className="text-[11px] font-mono text-indigo-400 hover:text-indigo-300"
            >
              Hide ▲
            </button>
          </div>
          <CourseCutoffStudio
            course={course}
            result={result}
            globalCutoffs={globalCutoffs || CURVE_PRESETS.standard}
            curveMode={curveMode}
            onSaveCustomCutoffs={onSaveCustomCutoffs || (() => {})}
            compact
          />
        </div>
      )}

      {/* Footer Navigation */}
      <div className="pt-2 border-t border-white/10 space-y-1.5 sm:space-y-0">
        <div className="sm:hidden space-y-1.5">
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => onJumpToStep(0)}
              className="py-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-200 text-[11px] font-bold border border-white/10 flex items-center justify-center gap-1 active:scale-95 touch-manipulation"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Subjects</span>
            </button>
            <button
              type="button"
              onClick={onOpenSubjectReport}
              className="py-2 rounded-xl bg-cyan-950/60 text-cyan-300 text-[11px] font-semibold border border-cyan-500/30 flex items-center justify-center gap-1 active:scale-95"
            >
              <Sparkles className="w-3 h-3 text-cyan-400" />
              <span>Report</span>
            </button>
            <button
              type="button"
              onClick={() => onJumpToStep(celebrationStep)}
              className="py-2 rounded-xl bg-obsidian-850 text-slate-300 text-[11px] font-semibold border border-white/10 flex items-center justify-center active:scale-95"
            >
              <span>Summary</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onEnterMissionControl}
            className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-extrabold shadow-sm flex items-center justify-center gap-1.5 active:scale-95 touch-manipulation transition-colors"
          >
            <span>Go to Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="hidden sm:flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onJumpToStep(0)}
            className="px-3.5 py-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-200 text-xs font-semibold border border-white/10 transition-colors flex items-center gap-1.5 active:scale-95"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Pick Another Subject</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSubjectReport}
              className="px-3 py-2 rounded-xl bg-cyan-950/60 hover:bg-cyan-900/60 text-cyan-300 hover:text-white text-xs font-semibold border border-cyan-500/40 transition-all flex items-center gap-1.5 active:scale-95"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Subject Report</span>
            </button>
            <button
              type="button"
              onClick={() => onJumpToStep(celebrationStep)}
              className="px-3 py-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 text-xs font-semibold border border-white/10 transition-all active:scale-95"
            >
              <span>Summary</span>
            </button>
            <button
              type="button"
              onClick={onEnterMissionControl}
              className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold shadow-sm transition-colors flex items-center gap-1.5 active:scale-95"
            >
              <span>Go to Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
