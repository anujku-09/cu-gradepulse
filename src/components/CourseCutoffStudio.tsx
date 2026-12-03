import React, { useState, useEffect } from 'react';
import { Sliders, RotateCcw, Check, Sparkles, ArrowRight } from 'lucide-react';
import { Course, CourseResult, CurveMode, GradeCutoffs, GradeLevel } from '../types';
import { CURVE_PRESETS, GRADE_COLORS, GRADE_POINTS, determineGrade } from '../utils/gradeCalculations';

interface CourseCutoffStudioProps {
  course: Course;
  result: CourseResult;
  globalCutoffs: GradeCutoffs;
  curveMode?: CurveMode;
  onSaveCustomCutoffs: (courseId: string, cutoffs: GradeCutoffs | undefined) => void;
  compact?: boolean;
}

const EDITABLE_TIERS: GradeLevel[] = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D'];

const SECTION_PRESETS: { id: string; label: string; cutoffs: GradeCutoffs }[] = [
  { id: 'std', label: 'Std (95+)', cutoffs: CURVE_PRESETS.standard },
  { id: 'strict', label: 'Strict (96+)', cutoffs: CURVE_PRESETS.strict },
  { id: 'lenient', label: 'Lenient (90+)', cutoffs: CURVE_PRESETS.lenient },
  {
    id: 'relaxed',
    label: 'Hard Paper (85+)',
    cutoffs: { 'A+': 85, 'A': 77, 'B+': 68, 'B': 60, 'C+': 52, 'C': 45, 'D': 40, 'F': 0 },
  },
];

export const CourseCutoffStudio: React.FC<CourseCutoffStudioProps> = ({
  course,
  result,
  globalCutoffs,
  onSaveCustomCutoffs,
  compact = false,
}) => {
  const [draftCutoffs, setDraftCutoffs] = useState<GradeCutoffs>(course.customCutoffs || globalCutoffs);
  const [savedToast, setSavedToast] = useState<boolean>(false);

  // Sync draft when switching subjects or global curve
  useEffect(() => {
    setDraftCutoffs(course.customCutoffs || globalCutoffs);
    setSavedToast(false);
  }, [course.id, course.customCutoffs, globalCutoffs]);

  const hasCustomOverride = !!course.customCutoffs;
  const draftGrade = determineGrade(result.totalWeightedScore, draftCutoffs);
  const draftTheme = GRADE_COLORS[draftGrade] || GRADE_COLORS['C'];

  const isDraftChanged = EDITABLE_TIERS.some(
    (g) => draftCutoffs[g] !== (course.customCutoffs || globalCutoffs)[g]
  );

  const matchesPreset = (preset: GradeCutoffs) =>
    EDITABLE_TIERS.every((g) => draftCutoffs[g] === preset[g]);

  const handleStep = (grade: GradeLevel, delta: number) => {
    setDraftCutoffs((prev) => ({
      ...prev,
      [grade]: Math.max(0, Math.min(100, Math.round((prev[grade] + delta) * 10) / 10)),
    }));
    setSavedToast(false);
  };

  const handleSave = () => {
    onSaveCustomCutoffs(course.id, { ...draftCutoffs, F: 0 });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const handleReset = () => {
    setDraftCutoffs(globalCutoffs);
    onSaveCustomCutoffs(course.id, undefined);
    setSavedToast(false);
  };

  return (
    <div className="space-y-2.5">
      {/* Live Grade Impact Preview & Status */}
      <div className="p-2.5 rounded-xl bg-obsidian-950/75 border border-indigo-500/25 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 text-xs font-mono">
          <Sliders className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
          <span className="text-slate-300">
            Score <strong className="text-white">{result.totalWeightedScore.toFixed(1)}</strong>
          </span>
          <ArrowRight className="w-3 h-3 text-slate-500" />
          <span className={`px-2 py-0.5 rounded font-bold border ${draftTheme.bg} ${draftTheme.text} ${draftTheme.border}`}>
            {draftGrade} [{GRADE_POINTS[draftGrade]}]
          </span>
          {draftGrade !== result.predictedGrade && (
            <span className="text-[10px] text-amber-300 font-semibold">
              (was {result.predictedGrade})
            </span>
          )}
        </div>

        <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
          hasCustomOverride
            ? 'bg-indigo-950/80 text-indigo-300 border-indigo-500/40'
            : 'bg-obsidian-900 text-slate-400 border-white/10'
        }`}>
          {hasCustomOverride ? `${course.code} Custom` : 'Global Curve'}
        </span>
      </div>

      {/* 1-Click Section Curve Presets */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1 mr-0.5">
          <Sparkles className="w-3 h-3 text-cyan-400" />
          Presets:
        </span>
        {SECTION_PRESETS.map((preset) => {
          const active = matchesPreset(preset.cutoffs);
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setDraftCutoffs({ ...preset.cutoffs });
                setSavedToast(false);
              }}
              className={`px-2 py-1 rounded-lg text-[10px] font-mono font-semibold border transition-all active:scale-95 ${
                active
                  ? 'bg-indigo-500/25 text-indigo-200 border-indigo-400/60'
                  : 'bg-obsidian-900 text-slate-300 border-white/10 hover:border-white/25'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* 7-Tier Editable Cutoff Matrix */}
      <div className={`grid gap-1.5 ${compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {EDITABLE_TIERS.map((g) => {
          const gTheme = GRADE_COLORS[g] || GRADE_COLORS['C'];
          return (
            <div
              key={g}
              className="p-2 rounded-xl bg-obsidian-950/80 border border-white/10 flex flex-col gap-1"
            >
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className={`font-extrabold ${gTheme.text}`}>{g}</span>
                <span className="text-[9px] text-slate-500">≥ cutoff</span>
              </div>

              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => handleStep(g, -1)}
                  aria-label={`Decrease ${g} cutoff`}
                  className="w-6 h-6 rounded bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 border border-white/10 text-xs font-bold flex items-center justify-center active:scale-90"
                >
                  -
                </button>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={draftCutoffs[g]}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setDraftCutoffs((prev) => ({ ...prev, [g]: Number.isNaN(val) ? 0 : Math.max(0, Math.min(100, val)) }));
                    setSavedToast(false);
                  }}
                  aria-label={`${g} cutoff value`}
                  className="w-12 py-0.5 rounded text-center num-input text-xs font-bold text-cyan-300 bg-obsidian-900 border border-white/10"
                />
                <button
                  type="button"
                  onClick={() => handleStep(g, 1)}
                  aria-label={`Increase ${g} cutoff`}
                  className="w-6 h-6 rounded bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 border border-white/10 text-xs font-bold flex items-center justify-center active:scale-90"
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Save & Reset Controls */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={handleReset}
          disabled={!hasCustomOverride && !isDraftChanged}
          className="px-2.5 py-1.5 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 disabled:opacity-45 text-slate-300 border border-white/10 text-[11px] font-semibold flex items-center gap-1 transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset Global</span>
        </button>

        <button
          type="button"
          onClick={handleSave}
          className={`px-3.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all active:scale-95 ${
            savedToast
              ? 'bg-emerald-600 text-white shadow-[0_0_12px_rgba(16,185,129,0.35)]'
              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-[0_0_12px_rgba(99,102,241,0.3)]'
          }`}
        >
          <Check className="w-3.5 h-3.5" />
          <span>{savedToast ? `Applied to ${course.code}` : `Apply to ${course.code}`}</span>
        </button>
      </div>
    </div>
  );
};
