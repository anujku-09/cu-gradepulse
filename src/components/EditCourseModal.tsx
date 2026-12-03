import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Sliders,
  Check,
  Trash2,
  Sparkles,
  Save,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from 'lucide-react';
import { Course, CourseType, SemesterId } from '../types';
import {
  convertCourseMode,
  CU_5TH_SEM_ELECTIVE_PRESETS,
  detectAssessmentSchemeFromCode,
} from '../data/courses';
import { SEMESTER_METADATA } from '../data/cseCatalog';

interface EditCourseModalProps {
  course: Course | null;
  currentSemester?: SemesterId;
  isOpen: boolean;
  onClose: () => void;
  onUpdateCourse: (updated: Course) => void;
  onDeleteCourse?: (courseId: string) => void;
}

const CREDIT_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 12];

const SPLIT_PRESETS: { label: string; extWt: number; extRaw: number }[] = [
  { label: '40/60', extWt: 60, extRaw: 60 },
  { label: '50/50', extWt: 50, extRaw: 60 },
  { label: '60/40', extWt: 40, extRaw: 40 },
  { label: '70/30', extWt: 30, extRaw: 60 },
  { label: '75/25', extWt: 25, extRaw: 60 },
];

export const EditCourseModal: React.FC<EditCourseModalProps> = ({
  course,
  currentSemester = 5,
  isOpen,
  onClose,
  onUpdateCourse,
  onDeleteCourse,
}) => {
  const isNep = currentSemester <= 4;
  const semMeta = SEMESTER_METADATA[currentSemester];

  const [name, setName] = useState(course?.name ?? '');
  const [code, setCode] = useState(course?.code ?? '');
  const [credits, setCredits] = useState<number>(course?.credits ?? 3);
  const [type, setType] = useState<CourseType>(course?.type ?? 'Theory');
  const [isExcluded, setIsExcluded] = useState<boolean>(!!course?.isExcluded);
  const [resetComponents, setResetComponents] = useState<boolean>(false);

  const [showCustomWeightage, setShowCustomWeightage] = useState(false);
  const [externalName, setExternalName] = useState(course?.externalName ?? 'External Theory Exam');
  const [externalRawMax, setExternalRawMax] = useState<number>(course?.externalRawMax ?? 60);
  const [externalWeightage, setExternalWeightage] = useState<number>(course?.externalWeightage ?? 60);
  const [manualScoreEntry, setManualScoreEntry] = useState<boolean>(!!course?.manualScoreEntry);

  useEffect(() => {
    if (!course) return;
    setName(course.name);
    setCode(course.code);
    setCredits(course.credits);
    setType(course.type);
    setIsExcluded(!!course.isExcluded);
    setExternalName(course.externalName);
    setExternalRawMax(course.externalRawMax);
    setExternalWeightage(course.externalWeightage);
    setManualScoreEntry(!!course.manualScoreEntry);
    setShowCustomWeightage(false);
    setResetComponents(false);
  }, [course, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const detectedType = useMemo(() => {
    return detectAssessmentSchemeFromCode(code, name);
  }, [code, name]);

  if (!isOpen || !course) return null;

  const handleQuickConvert = (targetType: CourseType, forceReset = false) => {
    setType(targetType);
    if (targetType !== type) setManualScoreEntry(false);
    if (forceReset) setResetComponents(true);

    if (targetType === 'Theory') {
      setExternalName('External Theory Exam');
      setExternalRawMax(60);
      setExternalWeightage(isNep ? 50 : 60);
    } else if (targetType === 'Practical') {
      setExternalName('External Viva / Voce');
      setExternalRawMax(40);
      setExternalWeightage(40);
    } else if (targetType === 'Hybrid') {
      setExternalName(isNep ? 'End Term Theory Exam' : 'End Term Hybrid Theory');
      setExternalRawMax(60);
      setExternalWeightage(isNep ? 25 : 30);
    } else if (targetType === 'ContinuousEvaluation') {
      setExternalName('Continuous Evaluation');
      setExternalRawMax(0);
      setExternalWeightage(0);
    } else if (targetType === 'DirectGrade') {
      setExternalName('Direct Grade');
      setExternalRawMax(100);
      setExternalWeightage(100);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    let updated: Course = {
      ...course,
      name: name.trim() || course.name,
      code: code.trim().toUpperCase() || course.code,
      credits: Number.isFinite(credits) ? Math.max(0, credits) : course.credits,
      isExcluded,
    };

    // Rebuild components if scheme type changed or user requested reset
    if (type !== course.type || resetComponents) {
      const tempCourse = type === course.type && resetComponents ? { ...updated, type: 'DirectGrade' as CourseType } : updated;
      updated = convertCourseMode(tempCourse, type, isNep);
      updated.isExcluded = isExcluded;
    }

    const cleanExtWeightage = Math.max(0, Math.min(100, Number(externalWeightage) || 0));
    const cleanExtRawMax = Math.max(0, Number(externalRawMax) || 0);
    const useManualScoreEntry = type !== 'DirectGrade' && manualScoreEntry;
    const originalInternalMax = course.components.reduce((sum, component) => sum + component.weightage, 0);
    const originalInternalScore = course.manualScoreEntry
      ? course.directInternalOverride ?? 0
      : course.directInternalOverride ?? course.components.reduce(
        (sum, component) => sum + (component.rawMax > 0 ? (component.rawObtained / component.rawMax) * component.weightage : 0),
        0,
      );
    const hasOriginalInternalScore = course.manualScoreEntry
      ? course.directInternalOverride !== undefined
      : course.directInternalOverride !== undefined || course.components.some((component) => component.rawObtained > 0);
    const originalExternalRatio = course.manualScoreEntry
      ? course.externalWeightage > 0 ? course.externalTargetScore / course.externalWeightage : 0
      : course.externalRawMax > 0 ? course.externalTargetScore / course.externalRawMax : 0;

    updated.externalName = externalName.trim() || updated.externalName;
    updated.externalRawMax = cleanExtRawMax;
    updated.externalWeightage = cleanExtWeightage;
    updated.manualScoreEntry = useManualScoreEntry || undefined;

    // Proportionally rescale internal components when user customizes external weightage so total = 100
    if (updated.type !== 'DirectGrade' && updated.components.length > 0) {
      const targetInternalSum = Math.max(0, 100 - cleanExtWeightage);
      const currentSum = updated.components.reduce((acc, c) => acc + c.weightage, 0);

      if (currentSum > 0 && Math.abs(currentSum - targetInternalSum) > 0.05) {
        const factor = targetInternalSum / currentSum;
        let runningSum = 0;
        updated.components = updated.components.map((comp, idx, arr) => {
          if (idx === arr.length - 1) {
            const remainder = Math.max(0, Math.round((targetInternalSum - runningSum) * 10) / 10);
            return { ...comp, weightage: remainder };
          }
          const scaled = Math.round(comp.weightage * factor * 10) / 10;
          runningSum += scaled;
          return { ...comp, weightage: scaled };
        });
      }
    }

    if (useManualScoreEntry && updated.type !== 'DirectGrade') {
      const newInternalMax = updated.components.reduce((sum, component) => sum + component.weightage, 0);
      updated.directInternalOverride = hasOriginalInternalScore && originalInternalMax > 0
        ? Math.max(0, Math.min(newInternalMax, (originalInternalScore / originalInternalMax) * newInternalMax))
        : undefined;
      updated.externalTargetScore = originalExternalRatio * cleanExtWeightage;
    } else if (course.manualScoreEntry && !useManualScoreEntry) {
      updated.directInternalOverride = undefined;
      updated.externalTargetScore = cleanExtRawMax > 0
        ? (course.externalWeightage > 0 ? course.externalTargetScore / course.externalWeightage : 0) * cleanExtRawMax
        : 0;
    }

    onUpdateCourse(updated);
    onClose();
  };

  const calculatedInternalWeightage = Math.max(0, 100 - externalWeightage);

  const schemeCards: { id: CourseType; title: string; sub: string; isEmerald?: boolean; isIndigo?: boolean }[] = [
    { id: 'Theory', title: `Theory (${isNep ? '50/50' : '40/60'})`, sub: isNep ? '50 Int / 50 Ext' : '40 Int / 60 Ext' },
    { id: 'Practical', title: 'Practical (60/40)', sub: '60 Lab / 40 Viva' },
    { id: 'Hybrid', title: `Hybrid (${isNep ? '75/25' : '70/30'})`, sub: isNep ? '55+20 / 25 Ext' : '70 PBL / 30 Ext' },
    { id: 'ContinuousEvaluation', title: '100% Internal', sub: '0 External', isEmerald: true },
    { id: 'DirectGrade', title: 'Direct Grade', sub: 'NPTEL / GP', isIndigo: true },
  ];

  const creditChoices = CREDIT_OPTIONS.includes(credits) ? CREDIT_OPTIONS : [...CREDIT_OPTIONS, credits].sort((a, b) => a - b);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-course-title"
      onClick={onClose}
      className="fixed inset-0 z-[75] overflow-y-auto bg-obsidian-950/80 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 animate-fadeIn"
    >
      <div
        className="relative w-full max-w-xl bg-obsidian-900 border border-white/15 rounded-2xl sm:rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col max-h-[92dvh] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-white/10 bg-obsidian-850/95 flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300 flex-shrink-0">
              <Sliders className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="min-w-0">
              <h2 id="edit-course-title" className="text-sm sm:text-base font-bold text-white flex items-center gap-2 flex-wrap">
                <span>Configure Subject</span>
                <span className="font-mono text-[11px] text-cyan-300 px-2 py-0.5 rounded bg-white/5 border border-white/10">
                  {course.code}
                </span>
                <span className="font-mono text-[10px] text-indigo-300 px-1.5 py-0.5 rounded bg-indigo-950/70 border border-indigo-500/30">
                  Sem {semMeta.roman}
                </span>
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Edit scheme, credits, weight split, or SGPA status
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close configure modal"
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors flex-shrink-0"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Scrollable Form */}
        <form onSubmit={handleSave} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4 overscroll-contain">
            {/* Auto-Detection Banner */}
            {detectedType !== type && (
              <div className="p-2.5 rounded-xl bg-indigo-950/40 border border-indigo-500/30 flex items-center justify-between gap-2 animate-fadeIn">
                <div className="flex items-center gap-2 text-xs text-indigo-200 min-w-0">
                  <Sparkles className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                  <span className="truncate">
                    Code suggests <strong>{detectedType}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickConvert(detectedType, true)}
                  className="px-2.5 py-1 rounded-lg bg-indigo-500/25 hover:bg-indigo-500/40 text-cyan-300 text-[11px] font-bold border border-indigo-500/40 transition-colors whitespace-nowrap"
                >
                  Apply
                </button>
              </div>
            )}

            {/* Evaluation Scheme Switcher */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-slate-200">
                  Assessment Scheme
                </label>
                {type !== 'DirectGrade' && (
                  <button
                    type="button"
                    onClick={() => handleQuickConvert(type, true)}
                    className="text-[10px] font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                    title={`Reset components to ${semMeta.title} defaults`}
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{resetComponents ? 'Will Reset' : `Reset ${isNep ? 'NEP' : 'Std'}`}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {schemeCards.map((sc) => {
                  const active = type === sc.id;
                  const activeCls = sc.isEmerald
                    ? 'bg-emerald-950/60 border-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                    : sc.isIndigo
                    ? 'bg-indigo-950/60 border-indigo-500 text-white shadow-[0_0_12px_rgba(99,102,241,0.2)]'
                    : 'bg-cyan-950/60 border-cyan-500 text-white shadow-[0_0_12px_rgba(6,182,212,0.2)]';
                  const checkCls = sc.isEmerald
                    ? 'text-emerald-400'
                    : sc.isIndigo
                    ? 'text-indigo-400'
                    : 'text-cyan-400';

                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => handleQuickConvert(sc.id)}
                      className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                        active ? activeCls : 'bg-obsidian-850 border-white/10 text-slate-300 hover:border-white/20'
                      }`}
                    >
                      <span className="text-xs font-bold flex items-center justify-between gap-1">
                        <span className="truncate">{sc.title}</span>
                        {active && <Check className={`w-3.5 h-3.5 flex-shrink-0 ${checkCls}`} />}
                      </span>
                      <span className="text-[10px] text-slate-400 mt-1 font-mono">{sc.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Official 5th Sem Elective Presets (Sem 5 Only) */}
            {currentSemester === 5 && (
              <div className="p-2.5 rounded-xl bg-cyan-950/30 border border-cyan-500/20 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-cyan-300">
                    Sem V Elective Quick Presets
                  </span>
                  <span className="text-[9px] font-mono text-slate-400">Sets B–F</span>
                </div>
                <select
                  onChange={(e) => {
                    const preset = CU_5TH_SEM_ELECTIVE_PRESETS.find((p) => p.name === e.target.value);
                    if (preset) {
                      setName(preset.name);
                      setCode(preset.code);
                      setCredits(preset.credits);
                      handleQuickConvert(preset.type, true);
                    }
                  }}
                  defaultValue=""
                  className="w-full px-2.5 py-1.5 rounded-lg bg-obsidian-900 border border-white/10 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none cursor-pointer"
                >
                  <option value="" disabled>-- Pick official Sem V elective --</option>
                  {CU_5TH_SEM_ELECTIVE_PRESETS.map((p, idx) => (
                    <option key={idx} value={p.name}>
                      [{p.set}] {p.name} ({p.type})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Subject Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Subject Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-obsidian-850 border border-white/10 text-white text-sm focus:border-cyan-500 focus:outline-none"
                required
              />
            </div>

            {/* Code & Credits */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Course Code
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-obsidian-850 border border-white/10 text-white font-mono text-sm focus:border-cyan-500 focus:outline-none uppercase"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Credits
                </label>
                <select
                  value={credits}
                  onChange={(e) => setCredits(parseFloat(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-obsidian-850 border border-white/10 text-white font-mono text-sm focus:border-cyan-500 focus:outline-none cursor-pointer"
                >
                  {creditChoices.map((cr) => (
                    <option key={cr} value={cr}>
                      {cr.toFixed(1)} {cr === 1 ? 'Credit' : 'Credits'}{cr === 0 ? ' (Non-Graded)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Custom Weightage & External Split Accordion */}
            {type !== 'DirectGrade' && (
              <div className="rounded-xl border border-white/10 bg-obsidian-850/60 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowCustomWeightage(!showCustomWeightage)}
                  className="w-full px-3.5 py-2.5 text-left flex items-center justify-between text-xs text-slate-300 hover:text-white transition-colors"
                >
                  <span className="flex items-center gap-1.5 font-medium">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Custom Weight Split</span>
                  </span>
                  <span className="text-[10px] font-mono text-cyan-400 flex items-center gap-1">
                    <span>{calculatedInternalWeightage}/{externalWeightage}</span>
                    {showCustomWeightage ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </span>
                </button>

                {showCustomWeightage && (
                  <div className="p-3.5 pt-2 border-t border-white/5 space-y-3 animate-fadeIn">
                    {/* Quick Split Chips */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-mono text-slate-400">Split:</span>
                      {SPLIT_PRESETS.map((sp) => {
                        const active = externalWeightage === sp.extWt && externalRawMax === sp.extRaw;
                        return (
                          <button
                            key={sp.label}
                            type="button"
                            onClick={() => {
                              setExternalWeightage(sp.extWt);
                              setExternalRawMax(sp.extRaw);
                              setManualScoreEntry(true);
                            }}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border transition-all ${
                              active
                                ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/60'
                                : 'bg-obsidian-900 text-slate-300 border-white/10 hover:border-white/25'
                            }`}
                          >
                            {sp.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-300 mb-1">
                          External Label
                        </label>
                        <input
                          type="text"
                          value={externalName}
                          onChange={(e) => setExternalName(e.target.value)}
                          placeholder="External Exam"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-obsidian-900 border border-white/10 text-xs text-white focus:border-cyan-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-slate-300 mb-1">
                          External Max Raw
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={externalRawMax}
                          onChange={(e) => {
                            setExternalRawMax(parseFloat(e.target.value) || 0);
                            setManualScoreEntry(true);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-obsidian-900 border border-white/10 text-xs font-mono text-cyan-300 focus:border-cyan-500 focus:outline-none text-center"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-slate-300 mb-1">
                          External Wt (%)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={externalWeightage}
                          onChange={(e) => {
                            setExternalWeightage(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)));
                            setManualScoreEntry(true);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-obsidian-900 border border-white/10 text-xs font-mono text-cyan-300 focus:border-cyan-500 focus:outline-none text-center"
                        />
                      </div>
                    </div>

                    <div className="p-2 rounded-lg bg-obsidian-900 border border-white/5 flex items-center justify-between text-[11px] font-mono">
                      <span className="text-slate-400">Auto-balanced Split:</span>
                      <span className="font-bold text-cyan-300">
                        {calculatedInternalWeightage} Int + {externalWeightage} Ext = 100
                      </span>
                    </div>

                    <label className="flex items-start gap-2.5 cursor-pointer p-2.5 rounded-lg bg-obsidian-900 border border-white/5">
                      <input
                        type="checkbox"
                        checked={manualScoreEntry}
                        onChange={(e) => setManualScoreEntry(e.target.checked)}
                        className="mt-0.5 w-4 h-4 rounded text-cyan-500 bg-obsidian-850 border-white/20 focus:ring-0 cursor-pointer"
                      />
                      <span className="text-[11px]">
                        <span className="font-semibold text-slate-200">Enter weighted totals manually</span>
                        <span className="text-slate-400 block">
                          Hides evaluation-item marks; enter Internal and External totals already scaled to this split.
                        </span>
                      </span>
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* SGPA Exclusion Checkbox */}
            <label className="flex items-center gap-2.5 cursor-pointer p-2.5 rounded-xl bg-obsidian-850 border border-white/10 hover:border-white/20">
              <input
                type="checkbox"
                checked={isExcluded}
                onChange={(e) => setIsExcluded(e.target.checked)}
                className="w-4 h-4 rounded text-rose-500 bg-obsidian-900 border-white/20 focus:ring-0 cursor-pointer"
              />
              <div className="text-xs">
                <span className="font-semibold text-slate-200">Exclude from SGPA</span>
                <span className="text-slate-400 block text-[11px]">Skips this subject in credits &amp; SGPA</span>
              </div>
            </label>
          </div>

          {/* Sticky Footer Actions */}
          <div className="px-4 sm:px-6 py-3 flex items-center justify-between gap-2 border-t border-white/10 bg-obsidian-850/95 flex-shrink-0">
            {onDeleteCourse ? (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Remove ${course.code} (${course.name})?`)) {
                    onDeleteCourse(course.id);
                    onClose();
                  }
                }}
                className="min-h-[38px] px-3 py-2 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 text-xs font-semibold border border-rose-500/30 flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Remove</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[38px] px-4 py-2 rounded-xl bg-obsidian-800 hover:bg-obsidian-700 text-slate-300 font-semibold text-xs border border-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[38px] px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs shadow-[0_0_15px_rgba(6,182,212,0.3)] flex items-center gap-1.5 transition-all active:scale-95"
              >
                <Save className="w-4 h-4" />
                <span>Save</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
