import React, { useState, useEffect } from 'react';
import {
  X,
  Sliders,
  Check,
  ClipboardPaste,
  Sparkles,
  Award,
} from 'lucide-react';
import { Course, CourseResult, GradeLevel, GradeCutoffs } from '../types';
import { GRADE_COLORS, GRADE_POINTS, getExternalInputMax } from '../utils/gradeCalculations';
import { CourseRegexPasteBox } from './CourseRegexPasteBox';
import { GradeTargetSnapper } from './GradeTargetSnapper';
import { CourseCutoffStudio } from './CourseCutoffStudio';

interface CourseDetailModalProps {
  course: Course | null;
  result: CourseResult | null;
  globalCutoffs: GradeCutoffs;
  onClose: () => void;
  onUpdateComponentMarks: (courseId: string, componentId: string, obtained: number) => void;
  onUpdateDirectInternal: (courseId: string, score: number | undefined) => void;
  onUpdateExternal: (courseId: string, score: number) => void;
  onUpdateDirectGrade: (courseId: string, grade: GradeLevel) => void;
  onQuickPreset: (courseId: string, preset: 'full' | 'average' | 'reset') => void;
  onSaveCustomCutoffs: (courseId: string, cutoffs: GradeCutoffs | undefined) => void;
  onOpenEditCourse?: (course: Course) => void;
  onConvertCourseMode?: (courseId: string, targetType: 'Theory' | 'Practical' | 'DirectGrade') => void;
}

export const CourseDetailModal: React.FC<CourseDetailModalProps> = ({
  course,
  result,
  globalCutoffs,
  onClose,
  onUpdateComponentMarks,
  onUpdateDirectInternal,
  onUpdateExternal,
  onUpdateDirectGrade,
  onQuickPreset,
  onSaveCustomCutoffs,
  onOpenEditCourse,
}) => {
  const [activeTab, setActiveTab] = useState<'components' | 'unlocker' | 'cutoffs'>('components');
  const [showRegexBox, setShowRegexBox] = useState(false);
  const [snapToast, setSnapToast] = useState<string | null>(null);

  // Reset sub-state cleanly when inspecting a different course
  useEffect(() => {
    setShowRegexBox(false);
    setSnapToast(null);
    if (course?.type === 'DirectGrade') {
      setActiveTab('cutoffs');
    }
  }, [course?.id, course?.type]);

  // Close on Escape key
  useEffect(() => {
    if (!course) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [course, onClose]);

  if (!course || !result) return null;

  const theme = GRADE_COLORS[result.predictedGrade];
  const hasCustomCutoffs = !!course.customCutoffs;
  const directGradeOptions: GradeLevel[] = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'F'];

  const componentStats = course.components.map((comp) => {
    const rawClamped = Math.max(0, Math.min(comp.rawObtained, comp.rawMax));
    const weightedScore = comp.rawMax > 0 ? (rawClamped / comp.rawMax) * comp.weightage : 0;
    const marksLost = comp.weightage - weightedScore;
    const lossPercentage = comp.weightage > 0 ? (marksLost / comp.weightage) * 100 : 0;

    return {
      ...comp,
      rawClamped,
      weightedScore: Math.round(weightedScore * 100) / 100,
      marksLost: Math.round(marksLost * 100) / 100,
      lossPercentage: Math.round(lossPercentage),
    };
  });

  const totalMarksLost = componentStats.reduce((acc, c) => acc + c.marksLost, 0);
  const externalInputMax = getExternalInputMax(course);
  const attendanceComp = course.components.find(
    (c) => c.category === 'Attendance' || c.name.toLowerCase().includes('attendance')
  );
  const hasFullAttendance = attendanceComp ? attendanceComp.rawObtained >= attendanceComp.rawMax : false;

  const schemeBadge =
    course.type === 'ContinuousEvaluation'
      ? '100% INTERNAL'
      : course.type === 'DirectGrade'
      ? 'DIRECT GRADE'
      : `${course.type.toUpperCase()} ${Math.round(result.maxInternalWeightage)}/${Math.round(course.externalWeightage)}`;

  const handleSnapFeedback = (msg: string) => {
    setSnapToast(msg);
    setTimeout(() => setSnapToast(null), 2400);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-detail-title"
      className="fixed inset-0 z-[70] bg-obsidian-950/80 backdrop-blur-md flex justify-end animate-fadeIn"
    >
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-2xl bg-obsidian-900 border-l border-white/10 h-full max-h-screen shadow-2xl p-4 sm:p-6 flex flex-col justify-between z-10 overflow-y-auto overscroll-contain">
        <div>
          {/* Header */}
          <div className="flex items-start justify-between pb-3 sm:pb-4 border-b border-white/10 gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <span className="font-mono text-xs font-bold text-cyan-400 px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800/60">
                  {course.code}
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  {course.credits.toFixed(1)} Cr
                </span>
                <span className="text-[10px] font-mono uppercase text-slate-300 px-2 py-0.5 rounded bg-obsidian-850 border border-white/10">
                  {schemeBadge}
                </span>
              </div>
              <h2 id="course-detail-title" className="text-lg sm:text-xl font-bold text-white mt-1.5 leading-snug break-words">
                {course.name}
              </h2>
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              {onOpenEditCourse && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenEditCourse(course);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-xs font-mono flex items-center gap-1 transition-colors"
                  title="Edit code, credits, or scheme"
                >
                  <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="hidden sm:inline">Config</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close inspector"
                className="p-2 rounded-xl bg-obsidian-800 hover:bg-obsidian-700 text-slate-400 hover:text-white border border-white/10 transition-colors touch-manipulation flex-shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Live Metrics Strip */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 my-3 sm:my-4">
            <div className="p-2.5 rounded-xl bg-obsidian-850/80 border border-white/10 text-center">
              <span className="text-[10px] text-slate-400 uppercase font-mono block">Internal Wt</span>
              <span className="text-base sm:text-lg font-bold font-mono text-cyan-400 tabular-nums">
                {result.weightedInternalScore.toFixed(1)}
                <span className="text-xs text-slate-500 font-normal">/{result.maxInternalWeightage.toFixed(0)}</span>
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-obsidian-850/80 border border-white/10 text-center">
              <span className="text-[10px] text-slate-400 uppercase font-mono block">External Wt</span>
              <span className="text-base sm:text-lg font-bold font-mono text-indigo-400 tabular-nums">
                {result.weightedExternalScore.toFixed(1)}
                <span className="text-xs text-slate-500 font-normal">/{result.maxExternalWeightage.toFixed(0)}</span>
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-obsidian-850/80 border border-white/10 text-center">
              <span className="text-[10px] text-slate-400 uppercase font-mono block">Total • Grade</span>
              <span className={`text-base sm:text-lg font-extrabold font-mono ${theme.text} tabular-nums`}>
                {result.totalWeightedScore.toFixed(0)} • {result.predictedGrade}
              </span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-white/10 gap-2 text-xs font-medium mb-4 overflow-x-auto no-scrollbar whitespace-nowrap">
            <button
              type="button"
              onClick={() => setActiveTab('components')}
              className={`pb-2.5 px-2.5 border-b-2 transition-all flex-shrink-0 ${
                activeTab === 'components'
                  ? 'border-cyan-400 text-cyan-300 font-semibold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Marks ({course.components.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('unlocker')}
              className={`pb-2.5 px-2.5 border-b-2 transition-all flex-shrink-0 flex items-center gap-1 ${
                activeTab === 'unlocker'
                  ? 'border-cyan-400 text-cyan-300 font-semibold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="w-3 h-3 text-cyan-400" />
              <span>Grade Snapper</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('cutoffs')}
              className={`pb-2.5 px-2.5 border-b-2 transition-all flex-shrink-0 flex items-center gap-1 ${
                activeTab === 'cutoffs'
                  ? 'border-indigo-400 text-indigo-300 font-semibold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sliders className="w-3 h-3 text-indigo-400" />
              <span>Cutoff Studio {hasCustomCutoffs ? '• Custom' : ''}</span>
            </button>
          </div>

          {/* TAB 1: Marks & Components */}
          {activeTab === 'components' && (
            <div className="space-y-3.5">
              {course.type === 'DirectGrade' ? (
                <div className="p-4 rounded-xl bg-obsidian-850/70 border border-white/10 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                    <Award className="w-4 h-4 text-indigo-400" />
                    <span>Expected Letter Grade</span>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {directGradeOptions.map((g) => {
                      const isSelected = (course.directGrade || 'A') === g;
                      const gTheme = GRADE_COLORS[g];
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => onUpdateDirectGrade(course.id, g)}
                          className={`py-2.5 rounded-xl text-xs font-mono font-bold border transition-all ${
                            isSelected
                              ? `${gTheme.bg} ${gTheme.border} ${gTheme.text} ring-2 ring-cyan-400/50`
                              : 'bg-obsidian-900 text-slate-400 border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div>{g}</div>
                          <div className="text-[10px] opacity-75">[{GRADE_POINTS[g]}]</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <>
                  {course.manualScoreEntry && (
                    <div className="p-3 rounded-xl bg-obsidian-850/70 border border-white/10 flex items-center justify-between gap-3">
                      <label htmlFor="manual-internal-total" className="text-xs font-semibold text-slate-200">
                        Internal weighted total
                      </label>
                      <div className="flex items-center gap-1 font-mono">
                        <input
                          id="manual-internal-total"
                          type="number"
                          min="0"
                          max={result.maxInternalWeightage}
                          step="0.5"
                          value={course.directInternalOverride === undefined ? '' : result.weightedInternalScore}
                          onChange={(e) => {
                            const raw = e.target.value;
                            onUpdateDirectInternal(course.id, raw === '' ? undefined : parseFloat(raw) || 0);
                          }}
                          className="w-20 px-2 py-1 rounded-lg text-center num-input text-sm font-bold text-cyan-300 bg-obsidian-950 border border-cyan-500/30"
                        />
                        <span className="text-[11px] text-slate-400">/ {result.maxInternalWeightage.toFixed(0)} wt</span>
                      </div>
                    </div>
                  )}

                  {!course.manualScoreEntry && (
                  <>
                  {/* Quick Fill & Paste Bar */}
                  <div className="flex items-center justify-between gap-2 flex-wrap text-xs p-2.5 rounded-xl bg-obsidian-850/60 border border-white/10">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {attendanceComp && (
                        <button
                          type="button"
                          onClick={() => {
                            const isFull = attendanceComp.rawObtained >= attendanceComp.rawMax;
                            onUpdateComponentMarks(course.id, attendanceComp.id, isFull ? 0 : attendanceComp.rawMax);
                          }}
                          className={`px-2 py-1 rounded-lg border transition-colors flex items-center gap-1 font-mono text-[11px] font-bold whitespace-nowrap ${
                            hasFullAttendance
                              ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50'
                              : 'bg-obsidian-800 text-slate-300 border-white/10 hover:border-white/20'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          <span>{hasFullAttendance ? `✓ +${attendanceComp.rawMax} Att` : `0/${attendanceComp.rawMax} Att`}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onQuickPreset(course.id, 'full')}
                        className="px-2 py-1 rounded-lg bg-emerald-950/60 text-emerald-300 border border-emerald-800/40 hover:bg-emerald-900 text-[11px] font-semibold"
                      >
                        100%
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickPreset(course.id, 'average')}
                        className="px-2 py-1 rounded-lg bg-cyan-950/60 text-cyan-300 border border-cyan-800/40 hover:bg-cyan-900 text-[11px] font-semibold"
                      >
                        75%
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickPreset(course.id, 'reset')}
                        className="px-2 py-1 rounded-lg bg-rose-950/60 text-rose-300 border border-rose-800/40 hover:bg-rose-900 text-[11px] font-semibold"
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowRegexBox(!showRegexBox)}
                        className={`px-2 py-1 rounded-lg border transition-colors flex items-center gap-1 font-mono text-[11px] font-semibold whitespace-nowrap ${
                          showRegexBox
                            ? 'bg-cyan-950 text-cyan-300 border-cyan-500/50'
                            : 'bg-white/[0.04] text-cyan-400 border-white/10 hover:border-cyan-500/30'
                        }`}
                      >
                        <ClipboardPaste className="w-3 h-3 text-cyan-400" />
                        <span>Paste CUIMS</span>
                      </button>
                    </div>

                    <span className="text-slate-400 font-mono text-[11px] whitespace-nowrap">
                      Lost: <strong className="text-rose-400">-{totalMarksLost.toFixed(1)} wt</strong>
                    </span>
                  </div>

                  {showRegexBox && (
                    <CourseRegexPasteBox
                      course={course}
                      onApplyMarks={(updates) => {
                        for (const u of updates) {
                          onUpdateComponentMarks(course.id, u.componentId, u.rawObtained);
                        }
                        setShowRegexBox(false);
                      }}
                      onClose={() => setShowRegexBox(false)}
                    />
                  )}

                  {/* Component Rows */}
                  <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                    {componentStats.map((comp) => {
                      const isAtt = comp.category === 'Attendance' || comp.name.toLowerCase().includes('attendance');
                      const isPracEval =
                        comp.category === 'PracticalEvaluation' ||
                        comp.name.toLowerCase().includes('practical end') ||
                        comp.name.toLowerCase().includes('practical eval');

                      return (
                        <div
                          key={comp.id}
                          className={`p-2.5 sm:p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                            isPracEval
                              ? 'bg-purple-950/25 border-purple-500/30'
                              : 'bg-obsidian-850/70 border-white/5 hover:border-white/15'
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-xs text-slate-200 truncate">
                                {comp.name}
                              </span>
                              {isPracEval && (
                                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-500/30">
                                  Assumed Ext Prac
                                </span>
                              )}
                              {comp.marksLost > 0 && (
                                <span className="text-[10px] font-mono text-rose-400 bg-rose-950/40 px-1.5 py-0.2 rounded border border-rose-800/40">
                                  -{comp.marksLost.toFixed(1)}
                                </span>
                              )}
                            </div>

                            <div className="w-full bg-obsidian-800 h-1.5 rounded-full mt-2 overflow-hidden border border-white/5">
                              <div
                                className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 rounded-full"
                                style={{ width: `${Math.max(0, 100 - comp.lossPercentage)}%` }}
                              />
                            </div>

                            <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1 font-mono">
                              <span>Max: {comp.rawMax}</span>
                              <span>Wt: {comp.weightage}</span>
                              <span className="text-cyan-300 font-semibold">
                                {comp.weightedScore.toFixed(1)} wt
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            {isAtt ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const isFull = comp.rawObtained >= comp.rawMax;
                                  onUpdateComponentMarks(course.id, comp.id, isFull ? 0 : comp.rawMax);
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all border flex items-center gap-1 ${
                                  comp.rawObtained >= comp.rawMax
                                    ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50'
                                    : 'bg-obsidian-800 text-slate-400 border-white/10 hover:text-white'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span>{comp.rawObtained >= comp.rawMax ? `${comp.rawMax}/${comp.rawMax}` : `0/${comp.rawMax}`}</span>
                              </button>
                            ) : (
                              <>
                                <input
                                  type="number"
                                  min="0"
                                  max={comp.rawMax}
                                  step="0.5"
                                  value={comp.rawObtained === 0 ? '' : comp.rawObtained}
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    onUpdateComponentMarks(course.id, comp.id, raw === '' ? 0 : (parseFloat(raw) || 0));
                                  }}
                                  placeholder="0"
                                  className="w-16 px-2 py-1 rounded text-center num-input text-xs font-bold text-cyan-300"
                                />
                                <span className="text-slate-400 text-xs font-mono whitespace-nowrap">/ {comp.rawMax}</span>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  </>
                  )}

                  {/* External Target Slider */}
                  {externalInputMax > 0 && (
                    <div className="p-3.5 rounded-xl bg-gradient-to-br from-obsidian-850 to-obsidian-800 border border-cyan-500/20 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-200 truncate">
                          {course.externalName}
                        </span>
                        <span className="font-mono text-xs text-cyan-400 font-bold whitespace-nowrap">
                          {course.externalTargetScore} / {externalInputMax}{course.manualScoreEntry ? ' wt' : ' raw'} ({result.weightedExternalScore.toFixed(1)} wt)
                        </span>
                      </div>

                      <input
                        type="range"
                        min="0"
                        max={externalInputMax}
                        step="0.5"
                        value={course.externalTargetScore}
                        onChange={(e) => onUpdateExternal(course.id, parseFloat(e.target.value))}
                        className="w-full h-2 bg-obsidian-950 rounded-lg slider-tactile appearance-none border border-white/10"
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 2: Interactive Grade Target Snapper */}
          {activeTab === 'unlocker' && (
            <div className="space-y-3">
              {snapToast && (
                <div className="p-2.5 rounded-xl bg-cyan-950/70 border border-cyan-400/50 text-cyan-200 text-xs font-mono flex items-center gap-2 animate-fadeIn">
                  <Check className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                  <span>{snapToast}</span>
                </div>
              )}
              <GradeTargetSnapper
                course={course}
                result={result}
                onUpdateExternal={onUpdateExternal}
                onSnapFeedback={handleSnapFeedback}
              />
            </div>
          )}

          {/* TAB 3: Interactive Cutoff Studio */}
          {activeTab === 'cutoffs' && (
            <CourseCutoffStudio
              course={course}
              result={result}
              globalCutoffs={globalCutoffs}
              onSaveCustomCutoffs={onSaveCustomCutoffs}
            />
          )}
        </div>

        {/* Footer */}
        <div className="pt-4 mt-4 border-t border-white/10 flex justify-end flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 rounded-xl bg-obsidian-800 hover:bg-obsidian-700 text-slate-200 font-semibold text-xs border border-white/10 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
