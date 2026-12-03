import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  TrendingUp,
  Award,
  ArrowUpRight,
  ArrowDownRight,
  Target,
  Calculator,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { SemesterId } from '../types';
import { SEMESTER_METADATA, getDefaultPreviousCredits } from '../data/cseCatalog';
import { calculateCgpaForecast } from '../utils/gradeCalculations';

interface CgpaForecasterModalProps {
  currentSgpa: number;
  semesterCredits: number;
  currentSemester?: SemesterId;
  isOpen: boolean;
  onClose: () => void;
  previousCgpa: number;
  previousCredits: number;
  onSavePreferences: (cgpa: number, credits: number) => void;
}

const MILESTONES = [
  { label: 'First Class', target: 7.50 },
  { label: 'Distinction', target: 8.00 },
  { label: 'Honors', target: 8.50 },
  { label: 'Merit Tier', target: 9.00 },
];

const QUICK_TARGETS = [7.5, 8.0, 8.5, 9.0];

export const CgpaForecasterModal: React.FC<CgpaForecasterModalProps> = ({
  currentSgpa,
  semesterCredits,
  currentSemester = 5,
  isOpen,
  onClose,
  previousCgpa,
  previousCredits,
  onSavePreferences,
}) => {
  const [prevCgpaInput, setPrevCgpaInput] = useState<number>(previousCgpa);
  const [prevCreditsInput, setPrevCreditsInput] = useState<number>(previousCredits);
  const [targetCgpa, setTargetCgpa] = useState<number>(8.50);
  const [showSemBreakdown, setShowSemBreakdown] = useState<boolean>(false);
  const [priorSemSgpas, setPriorSemSgpas] = useState<Record<number, number>>({});

  // Sync modal state when opened or semester/prefs change
  useEffect(() => {
    if (!isOpen) return;
    setPrevCgpaInput(previousCgpa);
    setPrevCreditsInput(previousCredits);
    setShowSemBreakdown(false);
    setPriorSemSgpas((prev) => {
      const next: Record<number, number> = { ...prev };
      for (let s = 1; s < currentSemester; s++) {
        if (next[s] === undefined) {
          next[s] = previousCgpa > 0 ? previousCgpa : 8.0;
        }
      }
      return next;
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, previousCgpa, previousCredits, currentSemester, onClose]);

  const semMeta = SEMESTER_METADATA[currentSemester];
  const prevSemRoman = currentSemester > 1 ? SEMESTER_METADATA[(currentSemester - 1) as SemesterId].roman : null;
  const defaultPrevCredits = getDefaultPreviousCredits(currentSemester);

  const forecast = useMemo(
    () => calculateCgpaForecast(prevCgpaInput, prevCreditsInput, currentSgpa, semesterCredits),
    [prevCgpaInput, prevCreditsInput, currentSgpa, semesterCredits]
  );

  const requiredSgpaInfo = useMemo(() => {
    const validPrevCr = Math.max(0, prevCreditsInput);
    const validPrevCgpa = Math.max(0, Math.min(10, prevCgpaInput));
    const validSemCr = Math.max(0, semesterCredits);
    const totalCr = validPrevCr + validSemCr;

    if (validSemCr <= 0 || totalCr <= 0) {
      return { valid: false as const, needed: 0, maxPossible: validPrevCgpa };
    }

    const needed = ((targetCgpa * totalCr) - (validPrevCgpa * validPrevCr)) / validSemCr;
    const maxPossible = ((validPrevCgpa * validPrevCr) + (10 * validSemCr)) / totalCr;
    return {
      valid: true as const,
      needed: Math.max(0, Math.round(needed * 100) / 100),
      maxPossible: Math.round(maxPossible * 100) / 100,
    };
  }, [targetCgpa, prevCgpaInput, prevCreditsInput, semesterCredits]);

  if (!isOpen) return null;

  const priorSemestersList = Array.from({ length: Math.max(0, currentSemester - 1) }, (_, idx) => (idx + 1) as SemesterId);

  const handleApplyBreakdown = () => {
    let totalPts = 0;
    let totalCr = 0;
    for (const s of priorSemestersList) {
      const cr = SEMESTER_METADATA[s].targetCredits;
      const sg = Math.max(0, Math.min(10, priorSemSgpas[s] || 0));
      totalPts += sg * cr;
      totalCr += cr;
    }
    if (totalCr > 0) {
      setPrevCgpaInput(Math.round((totalPts / totalCr) * 100) / 100);
      setPrevCreditsInput(totalCr);
    }
    setShowSemBreakdown(false);
  };

  const handleApply = () => {
    onSavePreferences(prevCgpaInput, prevCreditsInput);
    onClose();
  };

  const isSem1Baseline = currentSemester === 1 && prevCreditsInput === 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cgpa-forecaster-title"
      onClick={onClose}
      className="fixed inset-0 z-[75] overflow-y-auto bg-obsidian-950/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 animate-fadeIn"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-obsidian-900 border border-white/15 rounded-2xl sm:rounded-3xl shadow-2xl p-4 sm:p-6 overflow-hidden max-h-[92dvh] flex flex-col justify-between my-auto"
      >
        <div className="absolute -top-16 -right-16 w-56 h-56 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-white/10 gap-2.5 flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.25)] flex-shrink-0">
              <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="cgpa-forecaster-title" className="text-sm sm:text-lg font-bold text-white flex items-center gap-2 flex-wrap">
                <span>CGPA Forecaster</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/70 text-emerald-300 border border-emerald-500/35">
                  Sem {semMeta.roman}
                </span>
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {isSem1Baseline ? 'Sem I CGPA & target planner' : 'Live degree CGPA & target planner'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close forecaster"
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors touch-manipulation flex-shrink-0"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto space-y-3.5 my-3 pr-1 overscroll-contain">
          {/* Forecast Hero */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-obsidian-850/90 border border-emerald-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-[0_0_25px_rgba(16,185,129,0.12)]">
            <div>
              <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold tracking-wider">
                Projected CGPA
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-3xl sm:text-4xl font-extrabold font-mono text-emerald-400 tabular-nums">
                  {forecast.predictedCgpa > 0 ? forecast.predictedCgpa.toFixed(2) : '--.--'}
                </span>
                <span className="text-sm font-mono text-slate-400">/ 10.0</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1 text-[11px] font-mono flex-wrap text-slate-400">
                {!isSem1Baseline && (
                  <>
                    <span>Prior: {prevCgpaInput.toFixed(2)} ({prevCreditsInput} Cr)</span>
                    <span className="text-slate-600">•</span>
                  </>
                )}
                <span>Sem {semMeta.roman}: {currentSgpa > 0 ? currentSgpa.toFixed(2) : '--'} ({semesterCredits.toFixed(1)} Cr)</span>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-white/5">
              {isSem1Baseline ? (
                <span className="px-2.5 py-1 rounded-xl font-mono text-xs font-bold bg-cyan-950/70 text-cyan-300 border border-cyan-500/35">
                  Sem I Baseline
                </span>
              ) : (
                <span className={`px-2.5 py-1 rounded-xl font-mono text-xs font-bold flex items-center gap-1 border ${
                  forecast.cgpaDelta >= 0
                    ? 'bg-emerald-950/80 text-emerald-400 border-emerald-500/40'
                    : 'bg-rose-950/80 text-rose-400 border-rose-500/40'
                }`}>
                  {forecast.cgpaDelta >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                  {forecast.cgpaDelta >= 0 ? `+${forecast.cgpaDelta.toFixed(2)}` : forecast.cgpaDelta.toFixed(2)} CGPA
                </span>
              )}
              <span className="text-[10px] text-slate-400 sm:mt-1 font-mono">
                Total: {(prevCreditsInput + semesterCredits).toFixed(1)} Cr
              </span>
            </div>
          </div>

          {/* Prior History Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-obsidian-850/60 border border-white/10 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-200">
                  {prevSemRoman ? `Prior CGPA (Sem I–${prevSemRoman})` : 'Prior CGPA (Sem I = 0)'}
                </label>
                {currentSemester > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowSemBreakdown((v) => !v)}
                    className="text-[10px] font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-0.5"
                  >
                    <Calculator className="w-3 h-3" />
                    <span>Sem Calc</span>
                    {showSemBreakdown ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                )}
              </div>
              <input
                type="number"
                min="0"
                max="10"
                step="0.01"
                value={prevCgpaInput === 0 && currentSemester === 1 ? '' : prevCgpaInput}
                placeholder="0.00"
                onChange={(e) => setPrevCgpaInput(Math.max(0, Math.min(10, parseFloat(e.target.value) || 0)))}
                className="w-full px-3 py-1.5 rounded-lg num-input text-sm font-bold bg-obsidian-900 border border-white/10 text-white"
              />
            </div>

            <div className="p-3 rounded-xl bg-obsidian-850/60 border border-white/10 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-200">
                  Completed Credits
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPrevCreditsInput(defaultPrevCredits)}
                    className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-900/70"
                  >
                    Std: {defaultPrevCredits}
                  </button>
                  {currentSemester === 5 && (
                    <button
                      type="button"
                      onClick={() => setPrevCreditsInput(93)}
                      className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-950/70 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-900/70"
                    >
                      NEP: 93
                    </button>
                  )}
                </div>
              </div>
              <input
                type="number"
                min="0"
                max="200"
                step="1"
                value={prevCreditsInput === 0 && currentSemester === 1 ? '' : prevCreditsInput}
                placeholder="0"
                onChange={(e) => setPrevCreditsInput(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full px-3 py-1.5 rounded-lg num-input text-sm font-bold bg-obsidian-900 border border-white/10 text-white"
              />
            </div>
          </div>

          {/* Optional Per-Semester SGPA Quick Calculator (Sem 2–8) */}
          {showSemBreakdown && priorSemestersList.length > 0 && (
            <div className="p-3 rounded-xl bg-obsidian-950/80 border border-cyan-500/30 space-y-2.5 animate-fadeIn">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold text-cyan-300">
                  Prior Sem SGPAs
                </span>
                <button
                  type="button"
                  onClick={handleApplyBreakdown}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-500/40 text-[10px] font-mono font-bold"
                >
                  Apply to Prior CGPA
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {priorSemestersList.map((s) => (
                  <div key={s} className="p-2 rounded-lg bg-obsidian-900 border border-white/10">
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1">
                      <span>Sem {SEMESTER_METADATA[s].roman}</span>
                      <span>{SEMESTER_METADATA[s].targetCredits}Cr</span>
                    </div>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      step="0.01"
                      value={priorSemSgpas[s] ?? ''}
                      onChange={(e) =>
                        setPriorSemSgpas((prev) => ({
                          ...prev,
                          [s]: Math.max(0, Math.min(10, parseFloat(e.target.value) || 0)),
                        }))
                      }
                      className="w-full px-2 py-1 rounded text-center num-input text-xs font-bold bg-obsidian-850 border border-white/10 text-white"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Target CGPA Reverse Planner (All Semesters 1-8) */}
          <div className="p-3 rounded-xl bg-gradient-to-r from-indigo-950/40 via-obsidian-850/80 to-cyan-950/35 border border-indigo-500/30 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold text-indigo-200 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-cyan-400" />
                <span>Target CGPA Planner</span>
              </span>
              <div className="flex items-center gap-1 flex-wrap">
                {QUICK_TARGETS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTargetCgpa(t)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border transition-all ${
                      Math.abs(targetCgpa - t) < 0.01
                        ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/60'
                        : 'bg-obsidian-900 text-slate-400 border-white/10 hover:text-white'
                    }`}
                  >
                    {t.toFixed(1)}
                  </button>
                ))}
                <input
                  type="number"
                  min="4"
                  max="10"
                  step="0.05"
                  value={targetCgpa}
                  onChange={(e) => setTargetCgpa(Math.max(0, Math.min(10, parseFloat(e.target.value) || 0)))}
                  aria-label="Target Overall CGPA"
                  className="w-16 px-1.5 py-0.5 rounded-md num-input text-xs font-bold text-center bg-obsidian-900 border border-white/15 text-cyan-300"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-obsidian-900/80 border border-white/10 text-xs font-mono">
              <span className="text-slate-300">Required Sem {semMeta.roman} SGPA:</span>
              {!requiredSgpaInfo.valid ? (
                <span className="text-slate-400">No active credits</span>
              ) : requiredSgpaInfo.needed > 10 ? (
                <span className="text-rose-300 font-bold">
                  &gt;10.00 (Max {requiredSgpaInfo.maxPossible.toFixed(2)})
                </span>
              ) : currentSgpa >= requiredSgpaInfo.needed && currentSgpa > 0 ? (
                <span className="text-emerald-300 font-bold">
                  {requiredSgpaInfo.needed.toFixed(2)} ✓ Achieved
                </span>
              ) : (
                <span className="text-cyan-300 font-bold">
                  {requiredSgpaInfo.needed.toFixed(2)} / 10.0
                </span>
              )}
            </div>
          </div>

          {/* Degree Milestones */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider font-mono block">
              Degree Milestones
            </span>
            <div className="grid grid-cols-2 gap-2">
              {MILESTONES.map((m) => {
                const reached = forecast.predictedCgpa >= m.target;
                return (
                  <div
                    key={m.target}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-1.5 text-xs ${
                      reached
                        ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
                        : 'bg-obsidian-850/40 border-white/5 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Award className={`w-3.5 h-3.5 flex-shrink-0 ${reached ? 'text-emerald-400' : 'text-slate-500'}`} />
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-200 truncate text-[11px]">{m.label}</div>
                        <div className="text-[10px] font-mono opacity-80">≥ {m.target.toFixed(2)}</div>
                      </div>
                    </div>
                    <span className={`text-[10px] font-mono font-bold flex-shrink-0 ${reached ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {reached ? '✓' : `+${(m.target - forecast.predictedCgpa).toFixed(2)}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-white/10 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-obsidian-800 hover:bg-obsidian-700 text-slate-300 text-xs font-semibold border border-white/10 transition-colors text-center"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleApply}
            className="min-h-[40px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-[0_0_15px_rgba(16,185,129,0.3)] text-center"
          >
            Save & Apply
          </button>
        </div>
      </div>
    </div>
  );
};
