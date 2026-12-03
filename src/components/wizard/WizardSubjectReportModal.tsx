import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Sparkles,
  Target,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { Course, CourseResult } from '../../types';
import { GRADE_COLORS, getCourseExamInsight, getExternalInputMax } from '../../utils/gradeCalculations';
import { isCourseEntered } from './wizardUtils';

interface WizardSubjectReportModalProps {
  course: Course;
  result: CourseResult;
  totalGradedCredits: number;
  onClose: () => void;
  onFinishOnDashboard: () => void;
  onPickAnotherSubject: () => void;
}

export const WizardSubjectReportModal: React.FC<WizardSubjectReportModalProps> = ({
  course,
  result,
  totalGradedCredits,
  onClose,
  onFinishOnDashboard,
  onPickAnotherSubject,
}) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'breakdown'>('summary');
  const isUnentered = !isCourseEntered(course, result);
  const externalInputMax = getExternalInputMax(course);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[120] bg-obsidian-950/90 backdrop-blur-md flex flex-col justify-end sm:justify-center p-0 sm:p-4 animate-fadeIn select-none">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative w-full max-w-lg bg-obsidian-900 border-t sm:border border-cyan-500/30 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[88vh] mx-auto z-10">
        <div className="sm:hidden w-12 h-1 bg-white/20 rounded-full mx-auto my-2 flex-shrink-0" />

        {/* Header */}
        <div className="flex-shrink-0 flex items-start justify-between px-4 py-3 sm:p-4 border-b border-white/10 gap-2 bg-obsidian-900/95">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-mono text-xs font-bold text-cyan-400 px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-800/60">
                {course.code}
              </span>
              <span className="text-xs font-mono text-slate-300">
                {course.credits.toFixed(1)} Credits
              </span>
              <span className="text-[10px] font-mono text-slate-400 uppercase px-1.5 py-0.5 rounded bg-white/5 border border-white/10">
                {course.type}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-bold text-white leading-snug line-clamp-1">
              {course.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report modal"
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors flex-shrink-0 active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-Tabs Selector */}
        {course.components.length > 0 && course.type !== 'DirectGrade' && (
          <div className="flex-shrink-0 flex items-center border-b border-white/10 bg-obsidian-950/60 px-4 pt-1 gap-4 text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('summary')}
              className={`pb-2 border-b-2 transition-all font-semibold ${
                activeTab === 'summary'
                  ? 'border-cyan-400 text-cyan-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Grade &amp; Target Report
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('breakdown')}
              className={`pb-2 border-b-2 transition-all font-semibold flex items-center gap-1.5 ${
                activeTab === 'breakdown'
                  ? 'border-cyan-400 text-cyan-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>Assessment Breakdown</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-white/10 text-slate-300">
                {course.components.length}
              </span>
            </button>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 overscroll-contain">
          {activeTab === 'summary' || course.type === 'DirectGrade' || course.components.length === 0 ? (
            <>
              {/* Hero Grade Card */}
              <div className="p-3.5 sm:p-4 rounded-xl bg-gradient-to-br from-obsidian-850 to-obsidian-800 border border-cyan-500/20 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block mb-0.5">
                    Predicted Grade &amp; SGPA Impact
                  </span>
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span
                      className={`text-2xl sm:text-3xl font-extrabold font-mono ${
                        isUnentered
                          ? GRADE_COLORS['PENDING'].text
                          : GRADE_COLORS[result.predictedGrade]?.text || 'text-cyan-300'
                      }`}
                    >
                      {isUnentered ? 'Pending' : `Grade ${result.predictedGrade}`}
                    </span>
                    <span className="text-xs font-mono text-slate-300 font-semibold">
                      ({isUnentered ? '--' : result.gradePoint} Grade Points)
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 mt-1 block">
                    {isUnentered ? (
                      'Enter marks to calculate SGPA contribution'
                    ) : (
                      <>
                        Contributes{' '}
                        <strong className="text-cyan-300">
                          {(course.credits * result.gradePoint).toFixed(1)}
                        </strong>{' '}
                        Credit Points to SGPA
                      </>
                    )}
                  </span>
                </div>

                <div
                  className={`w-13 h-13 sm:w-14 sm:h-14 rounded-2xl flex flex-col items-center justify-center font-mono font-bold text-xl flex-shrink-0 border ${
                    isUnentered
                      ? `${GRADE_COLORS['PENDING'].bg} ${GRADE_COLORS['PENDING'].border} ${GRADE_COLORS['PENDING'].text}`
                      : `${GRADE_COLORS[result.predictedGrade]?.bg || 'bg-obsidian-850'} ${
                          GRADE_COLORS[result.predictedGrade]?.border || 'border-cyan-500/40'
                        } ${GRADE_COLORS[result.predictedGrade]?.text || 'text-cyan-300'} ${
                          GRADE_COLORS[result.predictedGrade]?.glow || ''
                        }`
                  }`}
                >
                  {isUnentered ? '—' : result.predictedGrade}
                </div>
              </div>

              {/* Marks Breakdown Grid */}
              {course.type !== 'DirectGrade' ? (
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-2 sm:p-2.5 rounded-xl bg-obsidian-850 border border-white/5">
                    <span className="text-[10px] font-mono text-slate-400 block">Total Score</span>
                    <span className="text-sm sm:text-base font-bold font-mono text-white">
                      {result.totalWeightedScore.toFixed(1)}
                    </span>
                    <span className="text-[10px] text-slate-500 block">/ 100.0</span>
                  </div>
                  <div className="p-2 sm:p-2.5 rounded-xl bg-obsidian-850 border border-white/5">
                    <span className="text-[10px] font-mono text-slate-400 block">Internal</span>
                    <span className="text-sm sm:text-base font-bold font-mono text-cyan-300">
                      {result.weightedInternalScore.toFixed(1)}
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      / {result.maxInternalWeightage} wt
                    </span>
                  </div>
                  <div className="p-2 sm:p-2.5 rounded-xl bg-obsidian-850 border border-white/5">
                    <span className="text-[10px] font-mono text-slate-400 block">External Target</span>
                    <span className="text-sm sm:text-base font-bold font-mono text-indigo-300">
                      {course.externalTargetScore}
                    </span>
                    <span className="text-[10px] text-slate-500 block">/ {externalInputMax} {course.manualScoreEntry ? 'weighted' : 'raw'}</span>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-xs flex items-center justify-between">
                  <span className="text-indigo-200">
                    Direct Letter Grade evaluation (MOOC / NPTEL transfer)
                  </span>
                  <span className="font-mono text-cyan-300 font-bold">{result.gradePoint} GP</span>
                </div>
              )}

              {/* Target Roadmap Strip */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Cohort Grade Roadmap:</span>
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 sm:hidden">Swipe ⇄</span>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1.5 sm:pb-0 no-scrollbar snap-x sm:grid sm:grid-cols-7 sm:gap-1.5">
                  {result.targetRequirements.map((req) => {
                    const isCurrent = result.predictedGrade === req.grade;
                    return (
                      <div
                        key={req.grade}
                        className={`min-w-[56px] flex-1 snap-start p-1.5 rounded-lg border text-center font-mono ${
                          isCurrent
                            ? 'bg-cyan-950/80 border-cyan-400 ring-1 ring-cyan-400 text-cyan-300'
                            : req.alreadyAchieved
                            ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                            : req.possible
                            ? 'bg-obsidian-850 border-white/10 text-slate-300'
                            : 'bg-obsidian-950/60 border-white/5 text-slate-600'
                        }`}
                      >
                        <div className="text-xs font-bold">{req.grade}</div>
                        <div className="text-[9px] text-slate-400">≥{result.gradeCutoffs[req.grade]}</div>
                        <div className="text-[9px] font-bold mt-0.5">
                          {req.alreadyAchieved ? '✓' : req.possible ? `${req.requiredExternalRaw}` : '✗'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Diagnostic Insight Banner */}
              <div className="p-3 rounded-xl bg-obsidian-850/80 border border-white/10 text-xs space-y-1.5">
                {(() => {
                  if (isUnentered) {
                    return (
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                        <span>Enter internal or external marks to unlock pass floor and grade targets.</span>
                      </span>
                    );
                  }
                  const insight = getCourseExamInsight(course, result, totalGradedCredits);
                  if (insight.passAlert) {
                    return (
                      <span className="text-rose-400 flex items-center gap-1.5 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>
                          {insight.passAlert.possible
                            ? `Need at least ${insight.passAlert.neededRaw}/${externalInputMax} in external to clear course.`
                            : `Red zone: Even ${externalInputMax}/${externalInputMax} stays below 40.`}
                        </span>
                      </span>
                    );
                  }
                  if (insight.nudge) {
                    return (
                      <span className="text-cyan-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                        <span>
                          +{insight.nudge.deltaRaw} external → <strong>Grade {insight.nudge.nextGrade}</strong>
                          {insight.nudge.sgpaBoost > 0 ? ` (+${insight.nudge.sgpaBoost.toFixed(2)} SGPA)` : ''}
                        </span>
                      </span>
                    );
                  }
                  if (insight.ceiling) {
                    return (
                      <span className="text-amber-300 flex items-center gap-1.5 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>
                          Max {insight.ceiling.maxGrade}: Even {externalInputMax}/{externalInputMax} stays{' '}
                          {insight.ceiling.maxGrade}.
                        </span>
                      </span>
                    );
                  }
                  if (result.predictedGrade === 'A+') {
                    return (
                      <span className="text-emerald-400 flex items-center gap-1.5 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>Top A+ tier reached ({result.gradeCutoffs['A+']}+).</span>
                      </span>
                    );
                  }
                  return (
                    <span className="text-slate-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                      <span>
                        Predicted Grade: <strong>{result.predictedGrade}</strong>
                      </span>
                    </span>
                  );
                })()}
              </div>
            </>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-slate-400 pb-1 border-b border-white/5">
                <span>Assessment Component</span>
                <span>Raw / Max (Weightage)</span>
              </div>
              {course.components.map((comp) => {
                const rawClamped = Math.max(0, Math.min(comp.rawObtained, comp.rawMax));
                const weighted = comp.rawMax > 0 ? (rawClamped / comp.rawMax) * comp.weightage : 0;
                const lost = comp.weightage - weighted;
                const isAtt = comp.category === 'Attendance' || comp.name.toLowerCase().includes('attendance');

                return (
                  <div
                    key={comp.id}
                    className="p-2.5 rounded-xl bg-obsidian-850 border border-white/5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-slate-200 truncate">{comp.name}</span>
                        {isAtt && (
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/50">
                            75% Rule
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                        Weight: {comp.weightage.toFixed(1)} wt
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0 font-mono">
                      <div className="text-xs font-bold text-white">
                        {comp.rawObtained}{' '}
                        <span className="text-[10px] text-slate-500 font-normal">/ {comp.rawMax}</span>
                      </div>
                      <div className="text-[10px] text-cyan-300 font-semibold">
                        +{weighted.toFixed(1)} wt
                        {lost > 0 && <span className="text-rose-400 font-normal ml-1">(-{lost.toFixed(1)})</span>}
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="p-2.5 rounded-xl bg-obsidian-800/80 border border-white/10 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-300 font-semibold">Total Internal Secured:</span>
                <span className="text-cyan-300 font-bold">
                  {result.weightedInternalScore.toFixed(1)} / {result.maxInternalWeightage.toFixed(1)} wt
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="flex-shrink-0 p-3 sm:p-4 bg-obsidian-950/95 backdrop-blur-md border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={onFinishOnDashboard}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-98"
          >
            <Sparkles className="w-4 h-4" />
            <span>Finish &amp; View This Subject on Dashboard 🚀</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPickAnotherSubject}
              className="flex-1 min-h-[38px] py-2 px-3 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-200 text-xs font-semibold border border-white/10 transition-colors"
            >
              ← Pick Another Subject
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[38px] py-2 px-3 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-400 hover:text-slate-200 text-xs font-semibold border border-white/10 transition-colors"
            >
              Keep Editing
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
