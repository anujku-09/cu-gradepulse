import React, { useState } from 'react';
import {
  ChevronRight,
  ChevronDown,
  ChevronUp,
  CheckCircle,
  SlidersHorizontal,
  Edit3,
  EyeOff,
  Check,
  ClipboardPaste,
  Settings2,
  ArrowLeftRight,
  Zap,
  Lock,
  Unlock,
  AlertTriangle,
  ArrowUpRight,
} from 'lucide-react';
import { Course, CourseResult, GradeLevel, CourseType } from '../types';
import { GRADE_COLORS, GRADE_POINTS, getCourseExamInsight } from '../utils/gradeCalculations';
import { CourseRegexPasteBox } from './CourseRegexPasteBox';

interface CourseBentoCardProps {
  course: Course;
  result: CourseResult;
  totalGradedCredits?: number;
  isDetailedView: boolean;
  onUpdateExternal: (courseId: string, score: number) => void;
  onUpdateDirectGrade: (courseId: string, grade: GradeLevel) => void;
  onLockGrade?: (courseId: string, grade: GradeLevel | undefined) => void;
  onUpdateDirectInternal: (courseId: string, score: number | undefined) => void;
  onUpdateComponentMarks: (courseId: string, componentId: string, score: number) => void;
  onToggleCourseExcluded: (courseId: string) => void;
  onQuickPreset: (courseId: string, preset: 'full' | 'average' | 'reset') => void;
  onInspect: (courseId: string) => void;
  onOpenEditCourse?: (course: Course) => void;
  onOpenSwapSubject?: (course: Course) => void;
  onConvertCourseMode?: (courseId: string, targetType: CourseType) => void;
}

export const CourseBentoCard: React.FC<CourseBentoCardProps> = ({
  course,
  result,
  totalGradedCredits,
  isDetailedView,
  onUpdateExternal,
  onUpdateDirectGrade,
  onLockGrade,
  onUpdateDirectInternal,
  onUpdateComponentMarks,
  onToggleCourseExcluded,
  onQuickPreset,
  onInspect,
  onOpenEditCourse,
  onOpenSwapSubject,
}) => {
  const [isAccordionOpen, setIsAccordionOpen] = useState(false);
  const [showRegexBox, setShowRegexBox] = useState(false);
  const [showGradeLockBar, setShowGradeLockBar] = useState(false);

  const {
    predictedGrade,
    gradePoint,
    weightedInternalScore,
    maxInternalWeightage,
    totalWeightedScore,
    targetRequirements,
  } = result;

  const isExcluded = !!course.isExcluded;
  const isLocked = !!course.lockedGrade && course.type !== 'DirectGrade';
  const isUnentered = !isLocked && totalWeightedScore === 0;
  const theme = isExcluded
    ? {
        text: 'text-slate-500',
        bg: 'bg-obsidian-900',
        border: 'border-white/10 border-dashed',
        glow: 'shadow-none',
        ring: 'rgba(255,255,255,0.1)',
      }
    : isUnentered
    ? GRADE_COLORS['PENDING']
    : GRADE_COLORS[predictedGrade] || GRADE_COLORS['C'];

  const internalRatio = maxInternalWeightage > 0 ? weightedInternalScore / maxInternalWeightage : 0;
  const internalPercent = Math.min(100, Math.round(internalRatio * 100));

  const gradePills: GradeLevel[] = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'F'];
  const lockGradePills: GradeLevel[] = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F'];
  const examInsight = getCourseExamInsight(course, result, totalGradedCredits);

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

  // Pick up to 3 top achievable snap targets (A+, A, B+, etc.) for quick 1-click snapping on card
  const quickSnapTiers = targetRequirements
    .filter((t) => (t.possible || t.alreadyAchieved) && t.grade !== 'D')
    .slice(-3);

  const schemeTag =
    course.type === 'Hybrid'
      ? `HYB ${Math.round(maxInternalWeightage)}/${Math.round(course.externalWeightage)}`
      : course.type === 'ContinuousEvaluation'
      ? '100% INT'
      : course.type === 'Practical'
      ? `PRAC ${Math.round(maxInternalWeightage)}/${Math.round(course.externalWeightage)}`
      : course.type === 'DirectGrade'
      ? 'DIRECT'
      : `TH ${Math.round(maxInternalWeightage)}/${Math.round(course.externalWeightage)}`;

  const schemePillStyle =
    course.type === 'Hybrid'
      ? 'bg-purple-950/60 text-purple-300 border-purple-500/30'
      : course.type === 'ContinuousEvaluation'
      ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30'
      : course.type === 'Practical'
      ? 'bg-amber-950/60 text-amber-300 border-amber-500/30'
      : course.type === 'DirectGrade'
      ? 'bg-indigo-950/60 text-indigo-300 border-indigo-500/30'
      : 'bg-cyan-950/60 text-cyan-300 border-cyan-500/30';

  const rawInternalComps = course.components.filter(
    (comp) => !pracEvalComp || comp.id !== pracEvalComp.id
  );

  return (
    <div
      id={`course-${course.id}`}
      className={`glass-card rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between h-full relative overflow-hidden transition-all duration-300 border ${
        isExcluded
          ? 'opacity-65 border-white/10 hover:opacity-100'
          : result.isBacklog
          ? 'border-rose-500/50 shadow-[0_0_25px_rgba(239,68,68,0.22)]'
          : theme.border
      }`}
    >
      {/* Excluded Banner */}
      {isExcluded && (
        <div className="mb-2.5 px-2.5 py-1.5 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-[11px] flex items-center justify-between gap-2">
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

      {/* ============================================================== */}
      {/* TOP SECTION: Header, Title, Single-Row Action Bar, Internals   */}
      {/* ============================================================== */}
      <div className="flex-1 flex flex-col">
        {/* 1. Single-Line Metadata & Grade Status */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 min-w-0">
            <span className="font-mono text-[11px] font-bold text-slate-100 px-2 py-0.5 rounded-md bg-white/[0.07] border border-white/10 whitespace-nowrap">
              {course.code}
            </span>
            <span className="text-[10px] font-mono text-cyan-300 font-semibold px-1.5 py-0.5 rounded-md bg-cyan-950/40 border border-cyan-800/40 whitespace-nowrap">
              {course.credits.toFixed(1)} Cr
            </span>
            <span className={`text-[9px] font-mono uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-md border whitespace-nowrap ${schemePillStyle}`}>
              {schemeTag}
            </span>
          </div>

          <div className="flex-shrink-0">
            {isExcluded ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border border-rose-500/30 bg-rose-950/40 text-rose-300 whitespace-nowrap">
                Excluded
              </span>
            ) : course.type !== 'DirectGrade' && onLockGrade ? (
              <button
                type="button"
                onClick={() => setShowGradeLockBar(!showGradeLockBar)}
                title="Tap to lock an expected grade (updates SGPA live)"
                className="flex items-center gap-1.5 group cursor-pointer"
              >
                {!isUnentered && !isLocked && (
                  <span className="text-[10px] font-mono text-slate-400 hidden sm:inline">
                    {totalWeightedScore.toFixed(0)}
                  </span>
                )}
                {isUnentered ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-medium border border-white/15 bg-obsidian-850 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-300 transition-colors whitespace-nowrap flex items-center gap-1">
                    <span>Pending</span>
                    <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                  </span>
                ) : (
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold font-mono border whitespace-nowrap flex items-center gap-1 transition-all group-hover:ring-1 group-hover:ring-cyan-400/50 ${theme.bg} ${theme.border} ${theme.text}`}>
                    {isLocked && <Lock className="w-2.5 h-2.5" />}
                    <span>{predictedGrade} ({gradePoint})</span>
                    <ChevronDown className="w-2.5 h-2.5 opacity-75" />
                  </span>
                )}
              </button>
            ) : isUnentered ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-medium border border-white/10 bg-obsidian-850 text-slate-400 whitespace-nowrap">
                Pending
              </span>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono text-slate-400 hidden sm:inline">
                  {totalWeightedScore.toFixed(0)}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold font-mono border whitespace-nowrap ${theme.bg} ${theme.border} ${theme.text}`}>
                  {predictedGrade} ({gradePoint})
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Optional Quick Grade-Lock Picker */}
        {showGradeLockBar && !isExcluded && course.type !== 'DirectGrade' && onLockGrade && (
          <div className="mt-2 p-1.5 rounded-xl bg-obsidian-950/90 border border-cyan-500/30 space-y-1.5 animate-fade-in">
            <div className="flex items-center justify-between px-1 text-[10px] font-mono">
              <span className="text-cyan-300 font-semibold flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" />
                <span>Quick Grade Lock (SGPA Play)</span>
              </span>
              {isLocked && (
                <button
                  type="button"
                  onClick={() => {
                    onLockGrade(course.id, undefined);
                    setShowGradeLockBar(false);
                  }}
                  className="text-amber-300 hover:text-amber-200 font-bold flex items-center gap-0.5"
                >
                  <Unlock className="w-2.5 h-2.5" />
                  <span>Unlock</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-8 gap-1">
              {lockGradePills.map((g) => {
                const active = course.lockedGrade === g;
                const gTheme = GRADE_COLORS[g];
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      onLockGrade(course.id, active ? undefined : g);
                      setShowGradeLockBar(false);
                    }}
                    className={`py-1 rounded-md text-[10px] font-mono font-bold border transition-all ${
                      active
                        ? `${gTheme.bg} ${gTheme.border} ${gTheme.text} ring-1 ring-cyan-400/60`
                        : 'bg-obsidian-900 text-slate-300 border-white/10 hover:border-cyan-500/40 hover:text-white'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. Aligned Subject Title */}
        <h3
          className="font-bold text-slate-100 text-sm sm:text-[15px] leading-snug line-clamp-2 min-h-[2.5rem] flex items-center mt-2"
          title={course.name}
        >
          {course.name}
        </h3>

        {/* 3. Single-Row Unified Action Toolbar */}
        <div className="mt-2 p-1 rounded-xl bg-obsidian-950/65 border border-white/[0.08] flex items-center justify-between gap-1 text-[10px] font-mono">
          <button
            type="button"
            onClick={() => onToggleCourseExcluded(course.id)}
            title={isExcluded ? 'Include in SGPA' : 'Exclude from SGPA'}
            className={`px-2 py-1 rounded-lg font-bold flex items-center gap-1 transition-all whitespace-nowrap flex-shrink-0 ${
              isExcluded
                ? 'bg-rose-950/60 text-rose-300 border border-rose-500/35'
                : 'bg-emerald-950/40 text-emerald-300 border border-emerald-500/25 hover:bg-emerald-900/50'
            }`}
          >
            {isExcluded ? <EyeOff className="w-3 h-3 text-rose-400" /> : <Check className="w-3 h-3 text-emerald-400" />}
            <span>{isExcluded ? 'Excl' : 'SGPA'}</span>
          </button>

          {attendanceComp && course.type !== 'DirectGrade' && (
            <button
              type="button"
              onClick={() => {
                onUpdateDirectInternal(course.id, undefined);
                const isFull = attendanceComp.rawObtained >= attendanceComp.rawMax;
                onUpdateComponentMarks(course.id, attendanceComp.id, isFull ? 0 : attendanceComp.rawMax);
              }}
              title="Toggle full attendance marks"
              className={`px-2 py-1 rounded-lg border transition-all flex items-center gap-1 font-semibold whitespace-nowrap flex-shrink-0 ${
                hasFullAttendance
                  ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/45'
                  : 'bg-obsidian-900 text-slate-400 border-white/10 hover:text-slate-200'
              }`}
            >
              <Check className="w-3 h-3" />
              <span>{hasFullAttendance ? `+${attendanceComp.rawMax}` : 'Att'}</span>
            </button>
          )}

          {course.type !== 'DirectGrade' && (
            <button
              type="button"
              onClick={() => setShowRegexBox(!showRegexBox)}
              title="Paste CUIMS marks"
              className={`px-2 py-1 rounded-lg border transition-all flex items-center gap-1 font-semibold whitespace-nowrap flex-shrink-0 ${
                showRegexBox
                  ? 'bg-cyan-950 text-cyan-200 border-cyan-500/50'
                  : 'bg-obsidian-900 text-cyan-400 border-white/10 hover:border-cyan-500/40'
              }`}
            >
              <ClipboardPaste className="w-3 h-3" />
              <span>Paste</span>
            </button>
          )}

          {onOpenSwapSubject && (
            <button
              type="button"
              onClick={() => onOpenSwapSubject(course)}
              title="Swap subject across classes/semesters"
              className="px-2 py-1 rounded-lg font-semibold text-cyan-300 hover:text-white bg-cyan-950/35 hover:bg-cyan-900/50 border border-cyan-500/25 flex items-center gap-1 transition-colors whitespace-nowrap flex-shrink-0"
            >
              <ArrowLeftRight className="w-3 h-3 text-cyan-400" />
              <span>Swap</span>
            </button>
          )}

          {onOpenEditCourse && (
            <button
              type="button"
              onClick={() => onOpenEditCourse(course)}
              title="Configure code, credits, or scheme"
              aria-label={`Configure ${course.code}`}
              className="p-1.5 rounded-lg text-slate-300 hover:text-cyan-300 bg-obsidian-900 hover:bg-white/10 border border-white/10 transition-colors flex-shrink-0"
            >
              <Settings2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Inline Paste CUIMS Box */}
        {showRegexBox && (
          <div className="mt-2.5">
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
          </div>
        )}

        {/* 4. Collapsible Internal Marks Box */}
        {course.type !== 'DirectGrade' && (
          <div className="mt-2.5 p-2.5 rounded-xl bg-obsidian-850/80 border border-white/10 space-y-2">
            {/* Weighted Internal Row + Progress Bar */}
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <Edit3 className="w-3 h-3 text-cyan-400 flex-shrink-0" />
                  <span className="text-xs font-semibold text-slate-200 truncate">
                    {course.directInternalOverride !== undefined ? 'Direct Internal' : 'Weighted Internal'}
                  </span>
                  {weightedInternalScore > 0 && (
                    <span className="text-[10px] font-mono text-cyan-400 font-bold">
                      {internalPercent}%
                    </span>
                  )}
                </div>
                <div className="mt-1.5 w-full max-w-[140px] h-1 rounded-full bg-obsidian-950 overflow-hidden border border-white/5">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-300"
                    style={{ width: `${internalPercent}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <input
                  type="number"
                  min="0"
                  max={maxInternalWeightage}
                  step="0.5"
                  value={
                    weightedInternalScore === 0 &&
                    course.directInternalOverride === undefined &&
                    course.components.every((c) => c.rawObtained === 0)
                      ? ''
                      : weightedInternalScore
                  }
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === '') {
                      onUpdateDirectInternal(course.id, 0);
                    } else {
                      const val = parseFloat(raw);
                      onUpdateDirectInternal(course.id, isNaN(val) ? 0 : val);
                    }
                  }}
                  placeholder="0.0"
                  aria-label={`Weighted internal score for ${course.code}`}
                  className="w-16 px-1.5 py-1 rounded-lg text-center num-input text-sm font-bold text-cyan-300 bg-obsidian-950/90 border border-cyan-500/30 focus:border-cyan-400 outline-none min-h-[34px]"
                />
                <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap">
                  / {maxInternalWeightage.toFixed(0)}
                </span>
              </div>
            </div>

            {/* Compact Assumed External Practical Row (Hybrid / Practical with End-Term Prac) */}
            {pracEvalComp && (
              <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[11px] font-semibold text-purple-300 truncate">
                    Ext Practical
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-purple-950/70 text-purple-300 border border-purple-500/30 flex-shrink-0">
                    {pracEvalComp.weightage}wt
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <input
                    type="number"
                    min="0"
                    max={pracEvalComp.rawMax}
                    step="0.5"
                    value={pracEvalComp.rawObtained === 0 ? '' : pracEvalComp.rawObtained}
                    onChange={(e) => {
                      onUpdateDirectInternal(course.id, undefined);
                      const raw = e.target.value;
                      onUpdateComponentMarks(course.id, pracEvalComp.id, raw === '' ? 0 : parseFloat(raw) || 0);
                    }}
                    placeholder="0"
                    aria-label={`External practical marks for ${course.code}`}
                    className="w-14 px-1.5 py-1 rounded-lg text-center num-input text-xs font-bold text-purple-300 bg-obsidian-950/90 border border-purple-500/35 focus:border-purple-400 outline-none min-h-[32px]"
                  />
                  <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap">
                    / {pracEvalComp.rawMax}
                  </span>
                </div>
              </div>
            )}

            {/* Collapsible Raw Marks Bar + Quick Fill */}
            <div className="pt-1.5 border-t border-white/5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setIsAccordionOpen(!isAccordionOpen)}
                className="flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold transition-colors"
              >
                {isAccordionOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>Raw Marks ({rawInternalComps.length})</span>
              </button>

              <div className="flex items-center gap-1 text-[9px] font-mono">
                <button
                  type="button"
                  onClick={() => onQuickPreset(course.id, 'average')}
                  className="px-1.5 py-0.5 rounded bg-obsidian-900 hover:bg-cyan-950/60 text-slate-400 hover:text-cyan-300 border border-white/10 transition-colors"
                  title="Simulate 75% internals"
                >
                  75%
                </button>
                <button
                  type="button"
                  onClick={() => onQuickPreset(course.id, 'full')}
                  className="px-1.5 py-0.5 rounded bg-obsidian-900 hover:bg-emerald-950/60 text-slate-400 hover:text-emerald-300 border border-white/10 transition-colors"
                  title="Simulate 100% internals"
                >
                  Max
                </button>
                {(weightedInternalScore > 0 || course.externalTargetScore > 0) && (
                  <button
                    type="button"
                    onClick={() => onQuickPreset(course.id, 'reset')}
                    className="px-1.5 py-0.5 rounded bg-obsidian-900 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 border border-white/10 transition-colors"
                    title="Clear course marks"
                  >
                    Clr
                  </button>
                )}
              </div>
            </div>

            {isAccordionOpen && (
              <div className="pt-2 border-t border-white/5 space-y-1.5 max-h-44 overflow-y-auto pr-1 overscroll-contain animate-fadeIn">
                {rawInternalComps.map((comp) => {
                  const isAtt = comp.category === 'Attendance' || comp.name.toLowerCase().includes('attendance');
                  return (
                    <div
                      key={comp.id}
                      className="px-2 py-1.5 rounded-lg bg-obsidian-900 border border-white/5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="text-slate-200 text-[11px] truncate block font-medium">
                          {comp.name}
                        </span>
                        <span className="text-[9px] font-mono text-slate-500">
                          {comp.weightage} wt
                        </span>
                      </div>

                      {isAtt ? (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateDirectInternal(course.id, undefined);
                            const isFull = comp.rawObtained >= comp.rawMax;
                            onUpdateComponentMarks(course.id, comp.id, isFull ? 0 : comp.rawMax);
                          }}
                          className={`px-2 py-1 rounded text-[10px] font-mono font-bold border transition-all flex-shrink-0 ${
                            comp.rawObtained >= comp.rawMax
                              ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50'
                              : 'bg-obsidian-800 text-slate-400 border-white/10'
                          }`}
                        >
                          {comp.rawObtained >= comp.rawMax ? `✓ ${comp.rawMax}/${comp.rawMax}` : `0/${comp.rawMax}`}
                        </button>
                      ) : (
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <input
                            type="number"
                            min="0"
                            max={comp.rawMax}
                            step="0.5"
                            value={comp.rawObtained === 0 ? '' : comp.rawObtained}
                            onChange={(e) => {
                              onUpdateDirectInternal(course.id, undefined);
                              const raw = e.target.value;
                              onUpdateComponentMarks(course.id, comp.id, raw === '' ? 0 : parseFloat(raw) || 0);
                            }}
                            placeholder="0"
                            className="w-12 px-1 py-0.5 rounded text-center num-input text-xs font-bold text-slate-100"
                          />
                          <span className="text-[10px] font-mono text-slate-400">/{comp.rawMax}</span>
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
          <div className="mt-2.5 p-2.5 rounded-xl bg-obsidian-850/80 border border-white/10 space-y-2">
            <span className="text-[11px] font-semibold text-slate-300 block">
              Expected Letter Grade
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {gradePills.map((g) => {
                const isSelected = (course.directGrade || 'A') === g;
                const gTheme = GRADE_COLORS[g];
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onUpdateDirectGrade(course.id, g)}
                    className={`py-1.5 rounded-lg text-xs font-mono font-bold border transition-all min-h-[34px] ${
                      isSelected
                        ? `${gTheme.bg} ${gTheme.border} ${gTheme.text} ring-1 ring-cyan-400/40`
                        : 'bg-obsidian-900 text-slate-400 border-white/10 hover:text-slate-200'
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

      {/* ============================================================== */}
      {/* BOTTOM SECTION (Flush-Aligned Across Grid): External + Snaps   */}
      {/* ============================================================== */}
      <div className="mt-3 pt-2.5 border-t border-white/[0.08] space-y-2">
        {course.type !== 'DirectGrade' && (
          course.type === 'ContinuousEvaluation' || course.externalRawMax === 0 ? (
            <div className="p-2.5 rounded-xl bg-emerald-950/25 border border-emerald-500/25 text-xs flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-emerald-300 font-semibold">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <span>100% Continuous Internal</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">No External</span>
            </div>
          ) : (
            <div className="space-y-1.5">
              {/* External Score Header + Input */}
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="text-slate-200 font-semibold flex items-center gap-1.5 min-w-0">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
                  <span className="truncate">
                    {course.type === 'Practical' ? 'External Practical / Viva' : 'External Theory'}
                  </span>
                </span>

                <div className="flex items-center gap-1 font-mono flex-shrink-0">
                  <input
                    type="number"
                    min="0"
                    max={course.externalRawMax}
                    step="0.5"
                    value={course.externalTargetScore === 0 ? '' : course.externalTargetScore}
                    onChange={(e) => {
                      const raw = e.target.value;
                      onUpdateExternal(course.id, raw === '' ? 0 : parseFloat(raw) || 0);
                    }}
                    placeholder="0"
                    aria-label={`External target score for ${course.code}`}
                    className="w-14 px-1.5 py-1 rounded-lg text-center num-input text-xs font-bold text-indigo-300 bg-obsidian-950/90 border border-indigo-500/30 focus:border-indigo-400 outline-none min-h-[32px]"
                  />
                  <span className="text-slate-400 text-[11px] whitespace-nowrap">/ {course.externalRawMax}</span>
                </div>
              </div>

              {/* Tactile Slider */}
              <input
                type="range"
                min="0"
                max={course.externalRawMax}
                step="0.5"
                value={course.externalTargetScore}
                onChange={(e) => onUpdateExternal(course.id, parseFloat(e.target.value) || 0)}
                aria-label={`External target slider for ${course.code}`}
                className="w-full h-2 bg-obsidian-800 rounded-lg slider-tactile appearance-none border border-white/10 cursor-pointer"
              />

              {/* Inline 1-Tap Grade Snap Chips */}
              {quickSnapTiers.length > 0 && (
                <div className="flex items-center justify-between gap-1.5 pt-0.5">
                  <span className="text-[10px] font-mono text-slate-500 flex items-center gap-0.5 flex-shrink-0">
                    <Zap className="w-2.5 h-2.5 text-cyan-400" />
                    <span>Snap:</span>
                  </span>
                  <div className="flex items-center gap-1 flex-wrap justify-end">
                    {quickSnapTiers.map((t) => {
                      const active = predictedGrade === t.grade && !isUnentered;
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
                          title={t.alreadyAchieved ? `${t.grade} secured` : `Set External to ${t.requiredExternalRaw}/${course.externalRawMax}`}
                        >
                          {t.grade} {t.alreadyAchieved ? '✓' : t.requiredExternalRaw}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Optional Detailed Cutoff Summary */}
              {isDetailedView && (
                <div className="text-[10px] font-mono text-slate-400 flex items-center justify-between pt-0.5">
                  <span>Score: {totalWeightedScore.toFixed(1)}/100</span>
                  <span>A+ ≥{result.gradeCutoffs['A+']}</span>
                </div>
              )}

              {/* Locked Grade Active Notice */}
              {isLocked && onLockGrade && (
                <div className="px-2 py-1 rounded-lg bg-cyan-950/40 border border-cyan-500/30 flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="text-cyan-200 flex items-center gap-1 truncate">
                    <Lock className="w-2.5 h-2.5 text-cyan-400 flex-shrink-0" />
                    <span className="truncate">Simulated at {course.lockedGrade} • Marks saved</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onLockGrade(course.id, undefined)}
                    className="text-amber-300 hover:text-amber-200 font-bold flex items-center gap-0.5 flex-shrink-0"
                  >
                    <Unlock className="w-2.5 h-2.5" />
                    <span>Unlock</span>
                  </button>
                </div>
              )}

              {/* Micro-Insights: Pass Floor Alert + Next-Grade Nudge / Ceiling */}
              {(examInsight.passAlert || examInsight.nudge || examInsight.ceiling || examInsight.isTopTier) && (
                <div className="space-y-1 pt-0.5">
                  {examInsight.passAlert && (
                    examInsight.passAlert.possible ? (
                      <button
                        type="button"
                        onClick={() => onUpdateExternal(course.id, examInsight.passAlert!.neededRaw)}
                        className={`w-full px-2 py-1 rounded-lg border text-[10px] font-mono font-semibold flex items-center justify-between gap-1.5 transition-all active:scale-[0.99] ${
                          examInsight.passAlert.urgent
                            ? 'bg-rose-950/50 border-rose-500/40 text-rose-200 hover:bg-rose-900/50'
                            : 'bg-amber-950/40 border-amber-500/35 text-amber-200 hover:bg-amber-900/40'
                        }`}
                      >
                        <span className="flex items-center gap-1 truncate">
                          <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                          <span>Need {examInsight.passAlert.neededRaw}/{course.externalRawMax} to pass</span>
                        </span>
                        <span className="text-[9px] uppercase tracking-wider opacity-80 flex-shrink-0">Tap</span>
                      </button>
                    ) : (
                      <div className="w-full px-2 py-1 rounded-lg bg-rose-950/60 border border-rose-500/45 text-rose-200 text-[10px] font-mono font-semibold flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 text-rose-400 flex-shrink-0" />
                        <span>Red zone: Even {course.externalRawMax}/{course.externalRawMax} stays &lt; 40</span>
                      </div>
                    )
                  )}

                  {examInsight.nudge && (
                    <button
                      type="button"
                      onClick={() => onUpdateExternal(course.id, examInsight.nudge!.requiredExternalRaw)}
                      className="w-full px-2 py-1 rounded-lg bg-cyan-950/40 hover:bg-cyan-900/45 border border-cyan-500/30 text-[10px] font-mono text-cyan-200 flex items-center justify-between gap-1.5 transition-all active:scale-[0.99]"
                    >
                      <span className="flex items-center gap-1 truncate">
                        <ArrowUpRight className="w-3 h-3 text-cyan-400 flex-shrink-0" />
                        <span>
                          +{examInsight.nudge.deltaRaw} ext → <strong>{examInsight.nudge.nextGrade}</strong>
                        </span>
                      </span>
                      {examInsight.nudge.sgpaBoost > 0 && (
                        <span className="text-emerald-300 font-bold flex-shrink-0">
                          +{examInsight.nudge.sgpaBoost.toFixed(2)} SGPA
                        </span>
                      )}
                    </button>
                  )}

                  {examInsight.ceiling && (
                    <div className="w-full px-2 py-1 rounded-lg bg-amber-950/35 border border-amber-500/30 text-[10px] font-mono text-amber-200 flex items-center gap-1 truncate">
                      <span>Max {examInsight.ceiling.maxGrade} • Even {course.externalRawMax}/{course.externalRawMax} stays {examInsight.ceiling.maxGrade}</span>
                    </div>
                  )}

                  {examInsight.isTopTier && (
                    <div className="w-full px-2 py-1 rounded-lg bg-emerald-950/35 border border-emerald-500/30 text-[10px] font-mono text-emerald-300 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                      <span>Top A+ tier reached</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        )}

        {/* Footer Action */}
        <button
          type="button"
          onClick={() => onInspect(course.id)}
          className="w-full min-h-[36px] py-1.5 px-3 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 active:scale-[0.99] text-slate-200 hover:text-white border border-white/10 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
        >
          <span>{course.customCutoffs ? 'Details • Custom Cutoffs' : 'Details • Snap & Cutoffs'}</span>
          <ChevronRight className="w-3.5 h-3.5 text-cyan-400" />
        </button>
      </div>
    </div>
  );
};
