import React from 'react';
import { Sparkles, Check, Zap, ShieldCheck, AlertCircle } from 'lucide-react';
import { Course, CourseResult, GradeLevel } from '../types';
import { GRADE_COLORS, GRADE_POINTS, determineGrade, getExternalInputMax } from '../utils/gradeCalculations';

interface GradeTargetSnapperProps {
  course: Course;
  result: CourseResult;
  onUpdateExternal: (courseId: string, score: number) => void;
  onSnapFeedback?: (msg: string) => void;
  compact?: boolean;
}

export const GradeTargetSnapper: React.FC<GradeTargetSnapperProps> = ({
  course,
  result,
  onUpdateExternal,
  onSnapFeedback,
  compact = false,
}) => {
  if (course.type === 'DirectGrade') {
    return (
      <div className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-500/30 text-xs text-indigo-200 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-indigo-400 flex-shrink-0" />
        <span>Direct Grade course — pick your expected letter grade directly on the card.</span>
      </div>
    );
  }

  const externalInputMax = getExternalInputMax(course);
  const hasExternal = externalInputMax > 0 && course.externalWeightage > 0;
  const maxAchievableTotal = Math.min(100, result.weightedInternalScore + result.maxExternalWeightage);
  const maxAchievableGrade: GradeLevel = determineGrade(maxAchievableTotal, result.gradeCutoffs);
  const maxGradeTheme = GRADE_COLORS[maxAchievableGrade] || GRADE_COLORS['C'];

  const bestSnapTier = [...result.targetRequirements]
    .reverse()
    .find((t) => t.possible || t.alreadyAchieved);

  const handleSnap = (grade: GradeLevel, rawScore: number, alreadyAchieved: boolean) => {
    if (!hasExternal) return;
    const nextScore = alreadyAchieved ? 0 : rawScore;
    onUpdateExternal(course.id, nextScore);
    if (onSnapFeedback) {
      onSnapFeedback(
        alreadyAchieved
          ? `Grade ${grade} secured by internals — External set to 0`
          : `Snapped ${grade}: External set to ${rawScore}/${externalInputMax}${course.manualScoreEntry ? ' weighted' : ''}`
      );
    }
  };

  return (
    <div className="space-y-2.5">
      {/* Top Insight & Ceiling Strip */}
      <div className="flex items-center justify-between gap-2 flex-wrap p-2.5 rounded-xl bg-obsidian-950/75 border border-white/10">
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <span className="font-mono text-slate-400">
            Internal: <strong className="text-cyan-300">{result.weightedInternalScore.toFixed(1)}</strong>/{result.maxInternalWeightage.toFixed(0)}wt
          </span>
          <span className="text-slate-600">•</span>
          <span className="font-mono text-slate-400 flex items-center gap-1">
            <span>Max Possible:</span>
            <span className={`px-1.5 py-0.5 rounded font-bold border ${maxGradeTheme.bg} ${maxGradeTheme.text} ${maxGradeTheme.border}`}>
              {maxAchievableGrade} ({maxAchievableTotal.toFixed(0)})
            </span>
          </span>
        </div>

        {hasExternal && bestSnapTier && (
          <button
            type="button"
            onClick={() =>
              handleSnap(bestSnapTier.grade, bestSnapTier.requiredExternalRaw, bestSnapTier.alreadyAchieved)
            }
            className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 hover:from-cyan-500/30 hover:to-indigo-500/30 text-cyan-200 border border-cyan-500/40 text-[11px] font-mono font-bold flex items-center gap-1 transition-all active:scale-95 whitespace-nowrap"
          >
            <Zap className="w-3 h-3 text-cyan-400" />
            <span>Snap Max ({bestSnapTier.grade})</span>
          </button>
        )}
      </div>

      {/* Zero External Notice for 100% Continuous Evaluation */}
      {!hasExternal && (
        <div className="p-2.5 rounded-xl bg-emerald-950/25 border border-emerald-500/25 text-[11px] text-emerald-200 flex items-center gap-2">
          <AlertCircle className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
          <span>100% Continuous Internal — tiers below show internal marks needed.</span>
        </div>
      )}

      {/* 7-Tier Interactive Snap Grid */}
      <div
        className={
          compact
            ? 'flex gap-2 overflow-x-auto no-scrollbar pb-1.5 pt-1 -mx-1 px-1 sm:grid sm:grid-cols-7 sm:gap-1.5 sm:overflow-visible sm:pb-0 sm:pt-0 sm:mx-0 sm:px-0'
            : 'grid grid-cols-2 sm:grid-cols-4 gap-2'
        }
      >
        {result.targetRequirements.map((req) => {
          const isCurrentGrade = result.predictedGrade === req.grade;
          const gTheme = GRADE_COLORS[req.grade] || GRADE_COLORS['C'];
          const cutoff = result.gradeCutoffs[req.grade];
          const effortPct =
            hasExternal && req.possible && !req.alreadyAchieved
              ? Math.min(100, Math.round((req.requiredExternalRaw / externalInputMax) * 100))
              : 0;
          const internalDeficit = Math.max(
            0.1,
            Math.ceil((cutoff - (result.weightedInternalScore + result.maxExternalWeightage)) * 10) / 10
          );

          const isClickable = hasExternal && (req.possible || req.alreadyAchieved);

          return (
            <button
              key={req.grade}
              type="button"
              disabled={!isClickable}
              onClick={() => handleSnap(req.grade, req.requiredExternalRaw, req.alreadyAchieved)}
              title={
                req.alreadyAchieved
                  ? `Grade ${req.grade} secured with current internals`
                  : req.possible && hasExternal
                  ? `Click to set External Target to ${req.requiredExternalRaw}/${externalInputMax}${course.manualScoreEntry ? ' weighted' : ''}`
                  : `Need +${internalDeficit} more internal weightage`
              }
              className={`p-2 rounded-xl border text-center transition-all flex flex-col items-center justify-between relative touch-manipulation ${
                compact ? 'min-h-[78px] w-[82px] sm:w-auto flex-shrink-0' : 'min-h-[84px]'
              } ${
                isClickable ? 'cursor-pointer active:scale-95' : 'cursor-default'
              } ${
                isCurrentGrade
                  ? `${gTheme.bg} ${gTheme.border} ring-2 ring-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.28)]`
                  : req.alreadyAchieved
                  ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-300 hover:border-emerald-400'
                  : req.possible && hasExternal
                  ? 'bg-obsidian-950/90 border-white/10 hover:border-cyan-500/50 text-slate-200 hover:bg-obsidian-850'
                  : 'bg-obsidian-950/50 border-white/5 text-slate-500'
              }`}
            >
              {isCurrentGrade && (
                <span className="absolute -top-1.5 -right-1 px-1.5 py-0.2 rounded bg-cyan-500 text-obsidian-950 font-bold text-[8px] uppercase tracking-wider shadow">
                  Now
                </span>
              )}

              <div className="flex items-center gap-1">
                <span className={`text-sm font-extrabold font-mono ${isCurrentGrade ? gTheme.text : 'text-white'}`}>
                  {req.grade}
                </span>
                <span className="text-[9px] font-mono text-slate-400">
                  [{GRADE_POINTS[req.grade]}]
                </span>
              </div>

              <div className="text-[10px] font-mono text-slate-400">
                ≥{cutoff}
              </div>

              <div className="mt-1 w-full space-y-1">
                {req.alreadyAchieved ? (
                  <span className="text-[9px] font-mono font-bold text-emerald-400 flex items-center justify-center gap-0.5">
                    <Check className="w-2.5 h-2.5" /> Secured
                  </span>
                ) : req.possible && hasExternal ? (
                  <>
                    <div className="text-[10px] font-mono font-bold text-cyan-300 bg-cyan-950/60 py-0.5 px-1 rounded border border-cyan-800/40">
                      {req.requiredExternalRaw}/{externalInputMax}{course.manualScoreEntry ? ' wt' : ''}
                    </div>
                    <div className="w-full h-1 rounded-full bg-obsidian-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-400 to-indigo-400"
                        style={{ width: `${effortPct}%` }}
                      />
                    </div>
                  </>
                ) : (
                  <span className="text-[9px] font-mono font-semibold text-amber-400/90 bg-amber-950/30 border border-amber-500/25 rounded px-1 py-0.5 block">
                    +{internalDeficit} int
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {hasExternal && (
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-0.5">
          <span className="flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-cyan-400" />
            <span>Tap any tile to snap External score</span>
          </span>
          <span>+int = extra internal wt needed</span>
        </div>
      )}
    </div>
  );
};
