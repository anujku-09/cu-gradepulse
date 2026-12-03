import React, { useState, useMemo } from 'react';
import { 
  X, 
  ClipboardPaste, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  FileText, 
  ArrowRight,
  Database,
  PlusCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { BatchYear, Course, SemesterId } from '../types';
import { DetectedUnloadedCourse, parseCuimsText, ParseResult } from '../utils/cuimsParser';

interface CuimsSmartPasteModalProps {
  courses: Course[];
  batchYear?: BatchYear;
  currentSemester?: SemesterId;
  isOpen: boolean;
  onClose: () => void;
  onApplyParsedMarks: (updates: { courseId: string; componentId: string; rawObtained: number }[]) => void;
  onAddDetectedCourses?: (detected: DetectedUnloadedCourse[]) => void;
}

function getSampleCuimsText(sem: SemesterId, batchYear: BatchYear): string {
  if (sem <= 4) {
    return `Mathematics-I (${batchYear}SMT-121)
Exam Description    Max. Marks    Marks Obtd.
Attendance Marks    2    2
Mid-Semester Test-1    20    17.5
Mid-Semester Test-2    20    18
Assignment    12    10.5
Surprise Test/Quiz    12    10
Case Study/Course Project    20    18

Engineering Physics (${batchYear}SPH-141)
Exam Description    Max. Marks    Marks Obtd.
Attendance Marks    2    2
MST-1 Hybrid    20    17
MST-2 Hybrid    20    18
Practical assessment-1    30    28
Practical assessment-2    30    27
Practical Mid Term    30    26
Assignment Mark    12    11`;
  }
  return `Computer Networks (${batchYear}CST-302)
Exam Description    Max. Marks    Marks Obtd.
Assignment/PBL    10    9.5
Mid-Semester Test-1    20    19.5
Quiz    4    4
Surprise Test    12    11
Mid-Semester Test-2    20    19.5

Probability and Statistics (${batchYear}SMT-341)
Exam Description    Max. Marks    Marks Obtd.
Assignment/PBL    10    10
Mid-Semester Test-1    20    18.5
Quiz    4    4
Surprise Test    12    11.5
Mid-Semester Test-2    20    19

Competitive Coding-II (${batchYear}CSP-305)
Exam Description    Max. Marks    Marks Obtd.
Experiment 1    30    29
Experiment 2    30    30
Experiment 3    30    28
Experiment 4    30    29
Experiment 5    30    28
Mid-Term Test    15    14.5`;
}

export const CuimsSmartPasteModal: React.FC<CuimsSmartPasteModalProps> = ({
  courses,
  batchYear = '24',
  currentSemester = 5,
  isOpen,
  onClose,
  onApplyParsedMarks,
  onAddDetectedCourses,
}) => {
  const [rawText, setRawText] = useState<string>('');
  const [addedDetectedIds, setAddedDetectedIds] = useState<Set<string>>(new Set());

  const parseResult: ParseResult = useMemo(() => {
    if (!rawText.trim()) {
      return { items: [], unmatchedLines: [], courseSummary: [], detectedUnloadedCourses: [] };
    }
    return parseCuimsText(rawText, courses, batchYear);
  }, [rawText, courses, batchYear]);

  if (!isOpen) return null;

  const handleApply = () => {
    if (parseResult.items.length === 0) return;

    const updates = parseResult.items.map(item => ({
      courseId: item.courseId,
      componentId: item.componentId,
      rawObtained: item.extractedObtained
    }));

    onApplyParsedMarks(updates);

    try {
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.6 }
      });
    } catch (e) {}

    onClose();
  };

  const handleAddAndAutoFillDetected = () => {
    if (!onAddDetectedCourses || parseResult.detectedUnloadedCourses.length === 0) return;
    onAddDetectedCourses(parseResult.detectedUnloadedCourses);
    const nextAdded = new Set(addedDetectedIds);
    parseResult.detectedUnloadedCourses.forEach(d => nextAdded.add(d.catalogSubject.id));
    setAddedDetectedIds(nextAdded);
    try {
      confetti({
        particleCount: 45,
        spread: 55,
        origin: { y: 0.6 }
      });
    } catch (e) {}
  };

  const handleLoadSample = () => {
    setRawText(getSampleCuimsText(currentSemester, batchYear));
  };

  const pendingDetected = parseResult.detectedUnloadedCourses.filter(
    d => !addedDetectedIds.has(d.catalogSubject.id)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-paste-title"
      onClick={onClose}
      className="fixed inset-0 z-[70] overflow-y-auto bg-obsidian-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-obsidian-900 border border-white/10 rounded-2xl shadow-2xl p-4 sm:p-6 overflow-hidden max-h-[92vh] flex flex-col justify-between"
      >
        
        {/* Glow ambient background */}
        <div className="absolute -top-16 -right-16 w-56 h-56 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-start sm:items-center justify-between pb-3 sm:pb-4 border-b border-white/10 gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-950/80 border border-cyan-500/40 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)] flex-shrink-0">
              <ClipboardPaste className="w-5 h-5" />
            </div>
            <div>
              <h2 id="smart-paste-title" className="text-base sm:text-lg font-bold text-white flex items-center gap-1.5 sm:gap-2 flex-wrap">
                CUIMS Smart Paste Parser
                <span className="text-[9px] sm:text-[10px] uppercase font-mono px-1.5 py-0.2 rounded bg-cyan-900/60 text-cyan-300 border border-cyan-700/60">
                  Regex Engine
                </span>
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Copy raw marks tables from CUIMS portal and paste here to auto-populate
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-obsidian-800 hover:bg-obsidian-700 text-slate-400 hover:text-white transition-colors touch-manipulation flex-shrink-0 min-w-[40px] min-h-[40px] flex items-center justify-center"
            title="Close parser"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Text Input Area */}
        <div className="my-3.5 space-y-2 flex-shrink-0">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-cyan-400" />
              Raw CUIMS Paste Area:
            </label>
            <button
              onClick={handleLoadSample}
              className="text-xs font-mono text-cyan-400 hover:text-cyan-300 underline flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" /> Load Sample Data
            </button>
          </div>

          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => {
              setRawText(e.target.value);
              setAddedDetectedIds(new Set());
            }}
            placeholder={`Paste CUIMS marks table here (e.g. '${batchYear}${currentSemester <= 4 ? 'SPH-141 Engineering Physics' : 'CST-302 Computer Networks'}', 'MST-1 18/20', 'Practical End Term 35/40')...`}
            className="w-full p-3 rounded-xl bg-obsidian-850 border border-white/10 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500 transition-all placeholder:text-slate-600"
          />
        </div>

        {/* Scrollable Results Container */}
        <div className="overflow-y-auto space-y-3 mb-3 pr-0.5">
          {/* Swapped / Unloaded Catalog Subject Auto-Discovery Banner */}
          {pendingDetected.length > 0 && onAddDetectedCourses && (
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-indigo-950/75 via-cyan-950/60 to-obsidian-850 border border-cyan-500/40 shadow-[0_0_20px_rgba(6,182,212,0.18)] space-y-2.5 animate-fadeIn">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <Database className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5 flex-wrap">
                      <span>Swapped / Cross-Class Subject Detected</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                        +{pendingDetected.length} Found
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      These subjects from the CU CSE catalog aren&apos;t in your current matrix yet:
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                {pendingDetected.map((det) => (
                  <div
                    key={det.catalogSubject.id}
                    className="p-2 rounded-lg bg-obsidian-950/70 border border-white/10 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] font-bold text-cyan-300 mr-1.5">
                        {det.formattedCode}
                      </span>
                      <span className="text-slate-100 font-semibold truncate">
                        {det.catalogSubject.name}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400 block">
                        {det.catalogSubject.credits.toFixed(1)} Cr • {det.catalogSubject.defaultType}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-500/30 flex-shrink-0">
                      {det.parsedComponents.length} marks ready
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleAddAndAutoFillDetected}
                className="w-full min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-[0_0_16px_rgba(6,182,212,0.3)] transition-all touch-manipulation"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Add Subject(s) &amp; Auto-Fill Marks in 1 Click</span>
              </button>
            </div>
          )}

          {/* Parsing Results Preview */}
          {parseResult.items.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono">
                  Matched Components ({parseResult.items.length} items across {parseResult.courseSummary.length} courses):
                </span>
                <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> High Confidence
                </span>
              </div>

              <div className="space-y-1.5 max-h-[200px] overflow-y-auto pr-1">
                {parseResult.items.map((item, idx) => (
                  <div
                    key={`${item.courseId}-${item.componentId}-${idx}`}
                    className="p-2.5 rounded-lg bg-obsidian-850/60 border border-white/5 flex items-center justify-between text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] text-cyan-400 font-semibold mr-1.5">
                        [{item.courseCode}]
                      </span>
                      <span className="text-slate-200 font-medium">
                        {item.componentName}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 font-mono flex-shrink-0">
                      <span className="text-slate-500 line-through text-[11px]">
                        {item.previousObtained}
                      </span>
                      <ArrowRight className="w-3 h-3 text-slate-500" />
                      <span className="text-emerald-400 font-bold">
                        {item.extractedObtained} / {item.rawMax}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {rawText.trim() && parseResult.items.length === 0 && pendingDetected.length === 0 && (
            <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>Could not extract matching components. Ensure the text contains assessment names like &quot;Experiment 1&quot;, &quot;MST-1&quot;, &quot;Assignment&quot; and marks numbers.</span>
            </div>
          )}
        </div>

        {/* Footer Actions (Responsive: wraps on mobile) */}
        <div className="pt-3 sm:pt-4 border-t border-white/10 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 flex-shrink-0">
          <button
            onClick={() => {
              setRawText('');
              setAddedDetectedIds(new Set());
            }}
            className="min-h-[44px] sm:min-h-[36px] px-3 py-2 sm:py-1.5 rounded-lg bg-obsidian-850 hover:bg-obsidian-800 text-slate-400 text-xs font-medium border border-white/10 transition-colors text-center touch-manipulation"
          >
            Clear Text
          </button>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <button
              onClick={onClose}
              className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl bg-obsidian-800 hover:bg-obsidian-700 text-slate-300 text-xs font-semibold border border-white/10 transition-colors text-center touch-manipulation"
            >
              {addedDetectedIds.size > 0 && parseResult.items.length === 0 ? 'Done' : 'Cancel'}
            </button>

            <button
              onClick={handleApply}
              disabled={parseResult.items.length === 0}
              className="min-h-[44px] sm:min-h-[38px] px-5 py-2.5 sm:py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 disabled:pointer-events-none text-white text-xs font-bold transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] flex items-center justify-center gap-2 touch-manipulation"
            >
              <Sparkles className="w-4 h-4" />
              <span>Apply {parseResult.items.length > 0 ? `All ${parseResult.items.length} Parsed Marks` : 'Parsed Marks'}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
