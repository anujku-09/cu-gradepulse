import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { 
  CheckCircle, 
  Sparkles, 
  ChevronLeft, 
  X,  
  Award, 
  GraduationCap, 
  SlidersHorizontal, 
  Edit3, 
  Check, 
  ArrowRight,
  TrendingUp,
  Layers,
  BookOpen,
  CalendarCheck,
  RotateCcw,
  Zap,
  ShieldCheck,
  AlertTriangle,
  Eye,
  EyeOff,
  ClipboardPaste,
  Sliders,
  HelpCircle,
  Target,
  ChevronDown,
  CheckCircle2,
  Heart,
  ArrowLeftRight,
  ArrowUpRight,
  Plus
} from 'lucide-react';
import { BatchYear, Course, CourseResult, GradeLevel, CurveMode, GradeCutoffs, CohortTrackId, CourseType, SemesterId } from '../types';
import { CURVE_PRESETS, GRADE_COLORS, GRADE_POINTS, determineGrade, getCourseExamInsight } from '../utils/gradeCalculations';
import { COHORT_TRACKS_INFO } from '../data/courses';
import { SEMESTER_METADATA, getActiveBatches, getDefaultBatchForSemester, stripBatchPrefix } from '../data/cseCatalog';
import { CourseRegexPasteBox } from './CourseRegexPasteBox';
import { MicroTooltip } from './MicroTooltip';
import { CreatorFooter } from './CreatorFooter';
import { GradeTargetSnapper } from './GradeTargetSnapper';
import { CourseCutoffStudio } from './CourseCutoffStudio';

interface SemesterSetupWizardProps {
  isOpen: boolean;
  onClose: () => void;
  courses: Course[];
  results: Record<string, CourseResult>;
  liveSgpa: number;
  totalGradedCredits: number;
  curveMode: CurveMode;
  currentTrackId: CohortTrackId;
  batchYear?: BatchYear;
  currentSemester?: SemesterId;
  hasPickedSemester?: boolean;
  onChangeSemesterPrompt?: () => void;
  onSelectBatch?: (batch: BatchYear) => void;
  onSelectSemester?: (sem: SemesterId) => void;
  onSelectTrack: (trackId: CohortTrackId) => void;
  onOpenTrackModal: () => void;
  onCurveChange: (mode: CurveMode) => void;
  onOpenCutoffModal: () => void;
  onUpdateExternal: (courseId: string, score: number) => void;
  onUpdateDirectGrade: (courseId: string, grade: GradeLevel) => void;
  onUpdateDirectInternal: (courseId: string, score: number | undefined) => void;
  onUpdateComponentMarks: (courseId: string, componentId: string, score: number) => void;
  onToggleCourseExcluded: (courseId: string) => void;
  onQuickPreset: (courseId: string, preset: 'full' | 'average' | 'reset') => void;
  onToggleAttendance: (courseId: string, full: boolean) => void;
  onClaimAllAttendance: () => void;
  onOpenEditCourse?: (course: Course) => void;
  onOpenSwapSubject?: (course: Course) => void;
  onOpenAddSubject?: () => void;
  onDeleteCourse?: (courseId: string) => void;
  onConvertCourseMode?: (courseId: string, targetType: CourseType) => void;
  globalCutoffs?: GradeCutoffs;
  onSaveCustomCutoffs?: (courseId: string, cutoffs: GradeCutoffs | undefined) => void;
  onOpenFeedback?: () => void;
  globalHearts?: number;
  onComplete: () => void;
}

export const SemesterSetupWizard: React.FC<SemesterSetupWizardProps> = ({
  isOpen,
  onClose,
  courses,
  results,
  liveSgpa,
  totalGradedCredits,
  curveMode,
  currentTrackId,
  batchYear = '24',
  currentSemester = 5,
  hasPickedSemester = true,
  onChangeSemesterPrompt,
  onSelectBatch,
  onSelectSemester,
  onSelectTrack,
  onOpenTrackModal,
  onCurveChange,
  onOpenCutoffModal,
  onUpdateExternal,
  onUpdateDirectGrade,
  onUpdateDirectInternal,
  onUpdateComponentMarks,
  onToggleCourseExcluded,
  onQuickPreset,
  onToggleAttendance,
  onClaimAllAttendance,
  onOpenEditCourse,
  onOpenSwapSubject,
  onOpenAddSubject,
  onDeleteCourse,
  onConvertCourseMode,
  globalCutoffs,
  onSaveCustomCutoffs,
  onOpenFeedback,
  globalHearts,
  onComplete,
}) => {
  const semMeta = SEMESTER_METADATA[currentSemester];
  // Step 0: Cohort Section Setup
  // Step 1..totalCourseSteps: The Semester V Courses
  // Step totalCourseSteps + 1: Celebration / Summary Deck
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(1); // 1 = forward, -1 = back
  const [showDetailedComponents, setShowDetailedComponents] = useState(true);
  const [showRegexBox, setShowRegexBox] = useState(false);
  const [allAttendanceClaimed, setAllAttendanceClaimed] = useState(false);
  const [showGradeUnlocker, setShowGradeUnlocker] = useState(false);
  const [showCutoffInspector, setShowCutoffInspector] = useState(false);
  const [showSingleSubjectModal, setShowSingleSubjectModal] = useState(false);
  const [singleSubjectTab, setSingleSubjectTab] = useState<'summary' | 'breakdown'>('summary');
  const [snapFeedback, setSnapFeedback] = useState<string | null>(null);
  const [showTrackGrid, setShowTrackGrid] = useState(false);
  const [yearFilterBatch, setYearFilterBatch] = useState<BatchYear | 'all'>('all');

  const isSemEntryGate = currentStep === 0 && !hasPickedSemester;

  const isCourseEntered = (c: Course, res?: CourseResult) =>
    c.type === 'DirectGrade'
      ? !!c.directGrade
      : !!c.lockedGrade || (!!res && (res.weightedInternalScore > 0 || res.weightedExternalScore > 0));

  const batchYearLabel: Record<string, string> = {
    '26': '1st Yr',
    '25': '2nd Yr',
    '24': '3rd Yr',
    '23': '4th Yr',
  };

  const currentTrack = COHORT_TRACKS_INFO.find(t => t.id === currentTrackId) || COHORT_TRACKS_INFO[0];

  // Ordered list of courses for the wizard:
  // Dynamically prioritizes core and specialization courses, including any custom added courses!
  const orderedCourses = useMemo(() => {
    if (currentSemester !== 5) {
      return courses;
    }

    const priorityBaseCodes = [
      'SMT-341', // Probability & Statistics (4.0 Cr)
      'CSH-301', // PBL in Java (3.0 Cr)
      'CSH-352', // Apple iOS App Dev (3.0 Cr)
      'CST-XXX', // Web Development Fundamentals (3.0 Cr)
      'CST-354', // ML Foundations (3.0 Cr)
      'CST-356', // Cloud Arch (3.0 Cr)
      'CST-358', // Network Security (3.0 Cr)
      'CST-360', // IoT Network Architecture (3.0 Cr)
      'PE-2',    // Professional Elective-II (3.0 Cr)
      'PE-3',    // Professional Elective-III (3.0 Cr)
      'PE-5',    // Legacy Professional Elective (3.0 Cr)
      'PE-5A',   // Dual NPTEL 1
      'PE-5B',   // Dual NPTEL 2
      'CST-302', // Computer Networks (3.0 Cr)
      'CSP-353', // Apple Frameworks Lab (3.0 Cr)
      'CSP-355', // AI Lab (3.0 Cr)
      'CSP-357', // DevOps Lab (3.0 Cr)
      'CSP-359', // Cyber Lab (3.0 Cr)
      'CSP-305', // Competitive Coding-II (2.0 Cr)
      'CSP-304', // Full Stack Development - II (1.0 Cr)
      'TDP-311', // Soft Skills-III (2.0 Cr)
      'TDT-312', // Aptitude-III (2.0 Cr)
    ];

    const result: Course[] = [];
    const addedIds = new Set<string>();

    for (const baseCode of priorityBaseCodes) {
      const match = courses.find(c => stripBatchPrefix(c.code) === baseCode && !addedIds.has(c.id));
      if (match) {
        result.push(match);
        addedIds.add(match.id);
      }
    }

    for (const c of courses) {
      if (!addedIds.has(c.id)) {
        result.push(c);
        addedIds.add(c.id);
      }
    }

    return result;
  }, [courses, currentSemester]);

  const totalCourseSteps = orderedCourses.length;
  const celebrationStep = totalCourseSteps + 1;

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && currentStep < celebrationStep) {
        setDirection(1);
        setCurrentStep(prev => prev + 1);
        setShowRegexBox(false);
        setShowGradeUnlocker(false);
        setShowCutoffInspector(false);
        setShowSingleSubjectModal(false);
        setSnapFeedback(null);
      } else if (e.key === 'ArrowLeft' && currentStep > 0) {
        setDirection(-1);
        setCurrentStep(prev => prev - 1);
        setShowRegexBox(false);
        setShowGradeUnlocker(false);
        setShowCutoffInspector(false);
        setShowSingleSubjectModal(false);
        setSnapFeedback(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentStep, celebrationStep, onClose]);

  // When reaching celebration step, fire confetti
  useEffect(() => {
    if (isOpen && currentStep === celebrationStep) {
      try {
        confetti({
          particleCount: 80,
          spread: 80,
          origin: { y: 0.55 },
          colors: ['#06b6d4', '#6366f1', '#10b981', '#f59e0b', '#ec4899']
        });
      } catch (e) {}
    }
  }, [isOpen, currentStep, celebrationStep]);

  if (!isOpen) return null;

  const activeCourse = currentStep >= 1 && currentStep <= totalCourseSteps ? orderedCourses[currentStep - 1] : null;
  const activeResult = activeCourse ? results[activeCourse.id] : null;

  // Check if course is unentered (0 marks entered yet)
  const isActiveCourseUnentered = activeCourse && activeResult
    ? (activeCourse.type === 'DirectGrade'
        ? !activeCourse.directGrade
        : activeResult.totalWeightedScore === 0 &&
          (activeCourse.directInternalOverride === undefined || activeCourse.directInternalOverride === 0) &&
          activeCourse.components.every(c => c.rawObtained === 0) &&
          activeCourse.externalTargetScore === 0)
    : false;

  // Check if active course has an attendance component
  const attendanceComp = activeCourse?.components.find(
    c => c.category === 'Attendance' || c.name.toLowerCase().includes('attendance')
  );
  const hasFullAttendance = attendanceComp ? attendanceComp.rawObtained >= attendanceComp.rawMax : false;

  // Assumed External Practical component (Hybrid / Practical courses)
  const pracEvalComp =
    activeCourse && (activeCourse.type === 'Hybrid' || activeCourse.type === 'Practical')
      ? activeCourse.components.find(
          c =>
            c.category === 'PracticalEvaluation' ||
            c.name.toLowerCase().includes('practical eval') ||
            c.name.toLowerCase().includes('practical end')
        )
      : undefined;

  const handleEnterMissionControl = () => {
    onComplete();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToStep = (stepIdx: number) => {
    setDirection(stepIdx > currentStep ? 1 : -1);
    setCurrentStep(stepIdx);
    setShowRegexBox(false);
    setShowGradeUnlocker(false);
    setShowCutoffInspector(false);
    setShowSingleSubjectModal(false);
    setSnapFeedback(null);
  };

  const handleSkipToDashboard = () => {
    onComplete();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClaimAll = () => {
    onClaimAllAttendance();
    setAllAttendanceClaimed(true);
    try {
      confetti({ particleCount: 30, spread: 50, origin: { y: 0.2 } });
    } catch (e) {}
  };

  // Grade pill options for Group B (PE-5)
  const gradePills: GradeLevel[] = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F'];

  // Animation variants (compact micro-slide to avoid horizontal layout shifting)
  const slideVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 48 : -48,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
      transition: {
        duration: 0.2,
        ease: 'easeOut',
      }
    },
    exit: (dir: number) => ({
      x: dir < 0 ? 48 : -48,
      opacity: 0,
      transition: {
        duration: 0.14,
        ease: 'easeIn',
      }
    })
  };

  // Check how many courses have non-zero marks
  const configuredCoursesCount = courses.filter(c => {
    if (c.type === 'DirectGrade') return !!c.directGrade;
    if (c.directInternalOverride !== undefined && c.directInternalOverride > 0) return true;
    const internalSum = c.components.reduce((acc, comp) => acc + comp.rawObtained, 0);
    return internalSum > 0 || c.externalTargetScore > 0;
  }).length;

  return (
    <div className="fixed top-14 sm:top-16 inset-x-0 bottom-0 z-40 overflow-y-auto overflow-x-hidden bg-obsidian-950/95 backdrop-blur-xl flex flex-col p-2 sm:px-5 sm:py-3 animate-fadeIn select-none">
      
      {/* ============================================================== */}
      {/* 1. TOP HEADER & LIVE PROGRESS HUB                             */}
      {/* ============================================================== */}
      <div className="w-full max-w-4xl mx-auto flex flex-col gap-1.5 sm:gap-2 flex-shrink-0 sticky top-0 sm:static z-20 bg-obsidian-950/95 sm:bg-transparent backdrop-blur-md sm:backdrop-blur-none pb-1.5 sm:pb-0">
        
        {/* Mobile Header (< 640px): Ergonomic, Non-Crowded, Zero Overflow */}
        <div className="sm:hidden flex flex-col gap-1.5 w-full bg-obsidian-900/95 px-3 py-2 rounded-2xl border border-white/10 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            {/* Left: Sparkles + Jump Selector */}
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
                  onChange={(e) => handleJumpToStep(parseInt(e.target.value))}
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

            {/* Right: Live SGPA + Exit */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <div className="flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-obsidian-850 border border-white/10">
                <span className="text-[9px] font-mono text-slate-400">SGPA:</span>
                <span className={`text-xs font-extrabold font-mono ${
                  liveSgpa >= 9.0 ? 'text-emerald-400' : liveSgpa >= 8.0 ? 'text-cyan-300' : liveSgpa >= 7.0 ? 'text-indigo-300' : liveSgpa > 0 ? 'text-amber-400' : 'text-slate-400'
                }`}>
                  {liveSgpa > 0 ? liveSgpa.toFixed(2) : '--'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleSkipToDashboard}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-obsidian-800 border border-white/10 active:scale-95"
                title="Exit cards to dashboard"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Animated Progress Bar */}
          <div className="w-full bg-obsidian-950 h-1.5 rounded-full overflow-hidden border border-white/5 relative">
            <motion.div
              className="h-full bg-gradient-to-r from-cyan-500 via-indigo-500 to-violet-500"
              initial={{ width: 0 }}
              animate={{ width: `${(currentStep / celebrationStep) * 100}%` }}
              transition={{ ease: 'easeInOut', duration: 0.3 }}
            />
          </div>

          {/* Step Helper Status */}
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 px-0.5">
            <span className="text-cyan-300 font-bold">
              {isSemEntryGate ? 'Step 1: Choose Semester' : currentStep === 0 ? 'Subject Hub' : currentStep === celebrationStep ? 'Summary' : `Subject ${currentStep} of ${totalCourseSteps}`}
            </span>
            <span className="text-slate-400 truncate max-w-[160px] text-right">
              {isSemEntryGate
                ? 'All Semesters (1–8)'
                : currentStep === 0
                ? (currentSemester === 5 ? currentTrack.name : `${semMeta.title} • '${batchYear}`)
                : currentStep === celebrationStep
                ? 'Ready'
                : activeCourse?.name}
            </span>
          </div>
        </div>

        {/* Desktop Header Bar (Single Row: h-12 / 48px - hidden sm:flex) */}
        <div className="hidden sm:flex items-center justify-between gap-1.5 sm:gap-2.5 h-12 bg-obsidian-900/90 px-2.5 sm:px-4 rounded-2xl border border-white/10 shadow-lg">
          
          {/* Left: Brand + Subject Jump Selector */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-br from-cyan-500/20 via-indigo-500/20 to-violet-500/20 border border-cyan-500/30 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.3)] flex-shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            </div>

            {isSemEntryGate ? (
              <span className="text-xs sm:text-sm font-bold text-slate-100 truncate">
                CU GradePulse • Select Your Semester (1–8)
              </span>
            ) : (
              /* Jump To Dropdown (Instant Subject Switcher) */
              <div className="flex items-center gap-1 min-w-0">
                <select
                  value={currentStep}
                  onChange={(e) => handleJumpToStep(parseInt(e.target.value))}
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

          {/* Right: Cutoff + SGPA + Exit */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            {/* Cutoff Curve Selector */}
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

            {/* Live Predicted SGPA badge */}
            <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-obsidian-850 border border-white/10 shadow-inner">
              <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider hidden sm:inline">SGPA:</span>
              <span className={`text-xs sm:text-sm font-extrabold font-mono ${
                liveSgpa >= 9.0 ? 'text-emerald-400' : liveSgpa >= 8.0 ? 'text-cyan-300' : liveSgpa >= 7.0 ? 'text-indigo-300' : liveSgpa > 0 ? 'text-amber-400' : 'text-slate-400'
              }`}>
                {liveSgpa > 0 ? liveSgpa.toFixed(2) : '--.--'}
              </span>
            </div>

            {/* Exit to Dashboard */}
            <button
              type="button"
              onClick={handleSkipToDashboard}
              className="px-2 sm:px-2.5 py-1 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-obsidian-800 hover:bg-white/10 border border-white/10 transition-colors flex items-center gap-1 shadow-sm whitespace-nowrap active:scale-95 touch-manipulation"
              title="Exit setup wizard and open full mission control dashboard"
            >
              <span className="hidden sm:inline">Dashboard</span>
              <X className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>
        </div>

        {/* Animated Progress Bar (Desktop) */}
        <div className="hidden sm:block w-full max-w-4xl mx-auto bg-obsidian-900 h-1.5 rounded-full overflow-hidden border border-white/5 relative">
          <motion.div
            className="h-full bg-gradient-to-r from-cyan-500 via-indigo-500 to-violet-500"
            initial={{ width: 0 }}
            animate={{ width: `${(currentStep / celebrationStep) * 100}%` }}
            transition={{ ease: 'easeInOut', duration: 0.3 }}
          />
        </div>

        {/* Step Navigation Dots (Desktop Only - hidden on initial universal semester picker) */}
        {!isSemEntryGate && (
          <div className="hidden sm:flex w-full max-w-4xl mx-auto items-center justify-center gap-1 overflow-x-auto no-scrollbar py-0.5">
            {Array.from({ length: celebrationStep + 1 }, (_, i) => {
              const isCompleted = i < currentStep;
              const isCurrent = i === currentStep;
              const course = i >= 1 && i <= totalCourseSteps ? orderedCourses[i - 1] : null;
              const res = course ? results[course.id] : null;
              const label = i === 0
                ? 'All Subjects'
                : i === celebrationStep
                ? 'Summary'
                : course?.code.startsWith('PE-')
                ? course.code
                : (course?.code.split('-')[1] || course?.code.slice(0, 6));

              return (
                <button
                  key={i}
                  onClick={() => handleJumpToStep(i)}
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

      {/* ============================================================== */}
      {/* 2. THE ANIMATED CARD STACK (AnimatePresence)                  */}
      {/* ============================================================== */}
      <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col justify-start sm:justify-center py-1 sm:py-2">
        <AnimatePresence mode="wait" custom={direction}>
          
          {/* ============================================================ */}
          {/* CARD 0: BATCH TRACK MODE (MNG VS GRADED)                     */}
          {/* ============================================================ */}
          {currentStep === 0 && isSemEntryGate && (
            <motion.div
              key="step-0-gate"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="glass-card rounded-2xl p-3 sm:p-6 border border-white/15 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="text-center space-y-1 sm:space-y-1.5 mb-3 sm:mb-5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[11px] sm:text-xs font-mono font-semibold bg-cyan-950/80 text-cyan-300 border border-cyan-800/60 whitespace-nowrap">
                  <GraduationCap className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>CU BE CSE • Semesters 1–8</span>
                </span>
                <h2 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight">
                  Which Semester Are You In?
                </h2>
                <p className="text-[11px] sm:text-sm text-slate-400 max-w-lg mx-auto leading-snug">
                  Pick your Batch Year or Semester to load subjects &amp; cutoffs.
                </p>
              </div>

              {/* Single-Row Compact Academic Year Filter Bar */}
              <div className="grid grid-cols-5 gap-1 sm:flex sm:items-center sm:justify-center sm:flex-wrap sm:gap-1.5 mb-3 sm:mb-4">
                <button
                  type="button"
                  onClick={() => setYearFilterBatch('all')}
                  className={`py-1.5 px-1.5 sm:px-3 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-mono font-bold border transition-all whitespace-nowrap text-center ${
                    yearFilterBatch === 'all'
                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/60'
                      : 'bg-obsidian-900 text-slate-400 border-white/10 hover:text-white'
                  }`}
                >
                  All (1–8)
                </button>
                {getActiveBatches().map((b) => {
                  const active = yearFilterBatch === b;
                  return (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setYearFilterBatch(active ? 'all' : b)}
                      className={`py-1.5 px-1 sm:px-3 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-mono font-bold border transition-all whitespace-nowrap text-center ${
                        active
                          ? 'bg-indigo-500/25 text-cyan-200 border-cyan-400/60'
                          : 'bg-obsidian-900 text-slate-400 border-white/10 hover:text-white'
                      }`}
                    >
                      <span>&apos;{b}</span>
                      <span className="hidden sm:inline font-normal opacity-80"> ({batchYearLabel[b] || 'CSE'})</span>
                    </button>
                  );
                })}
              </div>

              {/* Neutral 8-Semester Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-1 sm:mb-2">
                {([1, 2, 3, 4, 5, 6, 7, 8] as SemesterId[])
                  .filter((s) => yearFilterBatch === 'all' || getDefaultBatchForSemester(s) === yearFilterBatch)
                  .map((s) => {
                    const meta = SEMESTER_METADATA[s];
                    const autoBatch = getDefaultBatchForSemester(s);
                    const yrTag = batchYearLabel[autoBatch] || '';
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setYearFilterBatch('all');
                          onSelectSemester?.(s);
                        }}
                        className="group p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-obsidian-900/90 hover:bg-obsidian-850 border border-white/10 hover:border-cyan-400/60 text-left transition-all flex flex-col justify-between gap-1.5 sm:gap-2 min-h-[84px] sm:min-h-[104px] active:scale-[0.98] touch-manipulation shadow-sm hover:shadow-[0_0_20px_rgba(6,182,212,0.18)]"
                      >
                        <div className="flex items-center justify-between gap-1 min-w-0">
                          <span className="text-xs sm:text-base font-extrabold text-white group-hover:text-cyan-300 transition-colors whitespace-nowrap">
                            Sem {s}
                          </span>
                          <span className="text-[9px] sm:text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-cyan-300 border border-white/10 whitespace-nowrap flex-shrink-0">
                            &apos;{autoBatch} <span className="hidden sm:inline">• {yrTag}</span>
                          </span>
                        </div>

                        <p className="text-[10px] sm:text-[11px] text-slate-400 leading-snug line-clamp-1 sm:line-clamp-2">
                          {meta.subtitle}
                        </p>

                        <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/5 text-[9px] sm:text-[10px] font-mono whitespace-nowrap">
                          <span className="text-emerald-300 font-semibold">
                            {meta.targetCredits} Cr
                          </span>
                          <span className="text-cyan-400 group-hover:translate-x-0.5 transition-transform">
                            {s === 5 ? '9 Tracks →' : 'Open →'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </motion.div>
          )}

          {/* ============================================================ */}
          {/* CARD 0: PICKED SEMESTER SUBJECT HUB                          */}
          {/* ============================================================ */}
          {currentStep === 0 && !isSemEntryGate && (
            <motion.div
              key="step-0"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="glass-card rounded-2xl p-3 sm:p-5 border border-white/15 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
              
              <div className="text-center space-y-1.5 mb-4">
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-cyan-950/80 text-cyan-300 border border-cyan-800/60">
                    <GraduationCap className="w-3.5 h-3.5" />
                    CU BE CSE • Batch &apos;{batchYear} ({batchYearLabel[batchYear] || 'CSE'}) • {semMeta.title}
                  </span>
                  {onChangeSemesterPrompt && (
                    <button
                      type="button"
                      onClick={onChangeSemesterPrompt}
                      className="px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 hover:text-cyan-300 border border-white/15 transition-colors"
                    >
                      ← Change Sem
                    </button>
                  )}
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight">
                  {semMeta.title} Quick Subject Hub
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto">
                  Tap any subject to enter marks, or jump straight to Dashboard.
                </p>
              </div>

              {/* BATCH YEAR & SEMESTER (1–8) AUTO-MAPPED SELECTOR */}
              {(onSelectBatch || onSelectSemester) && (
                <div className="mb-4 p-3 rounded-xl bg-obsidian-900/90 border border-white/10 space-y-2.5 text-left">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider font-mono">
                      Pick Batch Year &amp; Semester (1–8)
                    </span>

                    {onSelectBatch && (
                      <div className="inline-flex items-center flex-wrap gap-1 p-0.5 rounded-xl bg-obsidian-950 border border-white/10 self-start sm:self-auto">
                        {getActiveBatches().map((b) => {
                          const active = batchYear === b;
                          return (
                            <button
                              key={b}
                              type="button"
                              onClick={() => onSelectBatch(b)}
                              className={`min-h-[36px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition-all touch-manipulation flex items-center gap-1 ${
                                active
                                  ? 'bg-gradient-to-r from-cyan-500/25 to-indigo-500/25 text-cyan-300 border border-cyan-500/50 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
                              }`}
                            >
                              <span>&apos;{b}</span>
                              <span className="text-[9px] opacity-75 font-normal">({batchYearLabel[b] || ''})</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {onSelectSemester && (
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                      {([1, 2, 3, 4, 5, 6, 7, 8] as SemesterId[]).map((s) => {
                        const active = currentSemester === s;
                        const meta = SEMESTER_METADATA[s];
                        const autoBatch = getDefaultBatchForSemester(s);
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() => onSelectSemester(s)}
                            className={`min-h-[46px] sm:min-h-[42px] px-1 py-1.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center touch-manipulation active:scale-95 ${
                              active
                                ? 'bg-cyan-950/80 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.25)] ring-1 ring-cyan-500/40'
                                : 'bg-obsidian-850/70 border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                            }`}
                          >
                            <span className="text-[11px] font-mono font-extrabold leading-tight">
                              Sem {s}
                            </span>
                            <span className="text-[9px] font-mono text-slate-400 leading-tight mt-0.5">
                              &apos;{autoBatch} • {meta.targetCredits}Cr
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* COLLAPSIBLE ELECTIVE COHORT TRACK (Sem 5 Only) */}
              {currentSemester === 5 && (
                <div className="space-y-2 mb-4 text-left">
                  <div className="p-2.5 rounded-xl bg-obsidian-900/90 border border-white/10 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-base flex-shrink-0">{currentTrack.icon}</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-cyan-300 truncate">{currentTrack.name}</span>
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-white/5 border border-white/10 text-slate-400">
                            {currentTrack.badge}
                          </span>
                          <MicroTooltip content="Select your Sem 5 section's specialization track. Core marks are preserved when switching." />
                        </div>
                        <span className="text-[10px] text-slate-400 block truncate">
                          {currentTrack.electiveHighlight}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowTrackGrid(!showTrackGrid)}
                      className="px-2.5 py-1.5 rounded-lg bg-cyan-950/70 hover:bg-cyan-900/70 border border-cyan-500/40 text-cyan-300 text-[11px] font-mono font-semibold flex items-center gap-1 transition-all flex-shrink-0"
                    >
                      <span>{showTrackGrid ? 'Hide Tracks' : 'Switch Track (9)'}</span>
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showTrackGrid ? 'rotate-180' : ''}`} />
                    </button>
                  </div>

                  {showTrackGrid && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 animate-fadeIn">
                      {COHORT_TRACKS_INFO.map(track => {
                        const isSelected = track.id === currentTrackId;
                        return (
                          <button
                            key={track.id}
                            type="button"
                            onClick={() => {
                              onSelectTrack(track.id);
                              setShowTrackGrid(false);
                            }}
                            className={`p-2 sm:p-2.5 rounded-xl border text-left transition-all flex items-center gap-2 active:scale-95 touch-manipulation ${
                              isSelected
                                ? 'bg-gradient-to-r from-cyan-950/80 to-indigo-950/80 border-cyan-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.25)] ring-1 ring-cyan-500/50'
                                : 'bg-obsidian-900/80 hover:bg-obsidian-850 border-white/10 text-slate-300'
                            }`}
                          >
                            <span className="text-base sm:text-lg flex-shrink-0">{track.icon}</span>
                            <div className="min-w-0 flex-1">
                              <span className={`text-[11px] sm:text-xs font-bold block leading-tight truncate ${isSelected ? 'text-cyan-300' : 'text-slate-200'}`}>
                                {track.name}
                              </span>
                              <span className="text-[9px] text-slate-400 block truncate font-mono mt-0.5">
                                {track.badge}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* CLICKABLE SUBJECT SELECTOR HUB (All Semesters 1–8) */}
              <div className="mb-4 p-3 sm:p-3.5 rounded-xl bg-obsidian-850/80 border border-cyan-500/25 text-left space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <span className="text-xs font-bold text-cyan-300">
                      {currentSemester === 5 ? `${currentTrack.name} Subjects` : `${semMeta.title}: ${semMeta.subtitle}`}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/70 text-emerald-300 border border-emerald-500/30">
                      {orderedCourses.length} Subjects • {orderedCourses.filter(c => !c.isExcluded).reduce((s, c) => s + c.credits, 0).toFixed(1)} Cr
                    </span>
                    {liveSgpa > 0 && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-500/40">
                        SGPA {liveSgpa.toFixed(2)}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleSkipToDashboard}
                    className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 hover:from-cyan-500/30 hover:to-indigo-500/30 text-cyan-200 border border-cyan-400/40 text-[11px] font-bold flex items-center gap-1 transition-all active:scale-95"
                  >
                    <span>Dashboard</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                {/* Interactive Subject Picker Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {orderedCourses.map((c, idx) => {
                    const stepNum = idx + 1;
                    const res = results[c.id];
                    const hasScore = c.type === 'DirectGrade'
                      ? !!c.directGrade
                      : !!res && (res.totalWeightedScore > 0 || (c.directInternalOverride !== undefined && c.directInternalOverride > 0) || c.components.some(comp => comp.rawObtained > 0) || c.externalTargetScore > 0);
                    const gradeTheme = res ? GRADE_COLORS[res.predictedGrade] : GRADE_COLORS.PENDING;

                    return (
                      <div
                        key={c.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleJumpToStep(stepNum)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleJumpToStep(stepNum);
                          }
                        }}
                        className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-all cursor-pointer touch-manipulation active:scale-[0.99] ${
                          c.isExcluded
                            ? 'bg-rose-950/20 border-rose-500/25 opacity-75 hover:opacity-100'
                            : hasScore
                            ? 'bg-cyan-950/25 border-cyan-500/40 hover:border-cyan-400/70'
                            : 'bg-obsidian-900/90 border-white/10 hover:border-cyan-500/40 hover:bg-obsidian-900'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-[10px] font-bold text-cyan-300">
                              {c.code}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              • {c.credits.toFixed(1)} Cr
                            </span>
                            {hasScore && res ? (
                              <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${gradeTheme.bg} ${gradeTheme.text} ${gradeTheme.border}`}>
                                {res.predictedGrade} ({res.totalWeightedScore.toFixed(0)})
                              </span>
                            ) : (
                              <span className="text-[9px] font-mono text-slate-400 group-hover:text-cyan-300 transition-colors">
                                Enter →
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-slate-200 truncate" title={c.name}>
                            {c.name}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 flex-shrink-0">
                          {onOpenSwapSubject && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenSwapSubject(c);
                              }}
                              title={`Swap ${c.code}`}
                              aria-label={`Swap ${c.code} ${c.name}`}
                              className="min-w-[30px] min-h-[30px] px-2 rounded-lg bg-white/5 hover:bg-cyan-500/20 text-slate-300 hover:text-cyan-300 border border-white/10 hover:border-cyan-500/40 text-[10px] font-mono font-semibold flex items-center gap-1 transition-all touch-manipulation"
                            >
                              <ArrowLeftRight className="w-3 h-3" />
                              <span className="hidden sm:inline">Swap</span>
                            </button>
                          )}
                          {onDeleteCourse && courses.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteCourse(c.id);
                              }}
                              title={`Remove ${c.code}`}
                              aria-label={`Remove ${c.code} ${c.name}`}
                              className="min-w-[30px] min-h-[30px] flex items-center justify-center rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-white/10 hover:border-rose-500/40 transition-all touch-manipulation"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Direct Add Subject Button (with Adjacent Semester Suggestions) */}
                {onOpenAddSubject && (
                  <button
                    type="button"
                    onClick={onOpenAddSubject}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-500/15 to-indigo-500/15 hover:from-cyan-500/25 hover:to-indigo-500/25 text-cyan-200 border border-dashed border-cyan-500/40 hover:border-cyan-400/60 text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.99] touch-manipulation"
                  >
                    <Plus className="w-4 h-4 text-cyan-400" />
                    <span>Add Subject (Adjacent Sem Suggestions)</span>
                  </button>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-3 border-t border-white/10">
                {configuredCoursesCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => handleJumpToStep(celebrationStep)}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-cyan-300 hover:text-cyan-200 text-xs font-semibold border border-cyan-500/30 transition-colors order-2 sm:order-1 text-center"
                  >
                    View Summary ({configuredCoursesCount} filled)
                  </button>
                ) : (
                  <span className="text-[11px] font-mono text-slate-400 order-2 sm:order-1">
                    Select any subject above to begin
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleSkipToDashboard}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-sm shadow-[0_0_20px_rgba(6,182,212,0.3)] flex items-center justify-center gap-2 transition-all order-1 sm:order-2 active:scale-95"
                >
                  <span>Go to Dashboard{liveSgpa > 0 ? ` (SGPA ${liveSgpa.toFixed(2)})` : ''}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* ============================================================ */}
          {/* CARDS 1 THROUGH N: THE SEMESTER V SUBJECTS                   */}
          {/* ============================================================ */}
          {currentStep >= 1 && currentStep <= totalCourseSteps && activeCourse && activeResult && (
            <motion.div
              key={`step-${currentStep}-${activeCourse.id}`}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="glass-card rounded-2xl p-3 sm:p-5 border border-white/15 shadow-2xl relative overflow-hidden"
            >
              {/* Mobile Subject Identity Header (< 640px) */}
              <div className="sm:hidden space-y-2 pb-2.5 border-b border-white/10">
                {/* Row 1: Badges Left, Grade Right */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-white/[0.08] text-white border border-white/10">
                      {activeCourse.code}
                    </span>
                    <span className="text-xs font-mono font-bold text-cyan-300">
                      {activeCourse.credits.toFixed(1)} Cr
                    </span>
                    <span className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border ${
                      activeCourse.type === 'Hybrid'
                        ? 'bg-purple-950/60 text-purple-300 border-purple-500/30'
                        : activeCourse.type === 'ContinuousEvaluation'
                        ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30'
                        : activeCourse.type === 'Practical'
                        ? 'bg-amber-950/60 text-amber-300 border-amber-500/30'
                        : activeCourse.type === 'DirectGrade'
                        ? 'bg-indigo-950/60 text-indigo-300 border-indigo-500/30'
                        : 'bg-cyan-950/60 text-cyan-300 border-cyan-500/30'
                    }`}>
                      {activeCourse.type === 'ContinuousEvaluation' ? '100% INT' : activeCourse.type === 'DirectGrade' ? 'DIRECT' : activeCourse.type.toUpperCase()}
                    </span>
                    {activeCourse.credits >= 3.0 && (
                      <span className="text-[9px] font-semibold text-amber-300 bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800/40">
                        ⚡ Core
                      </span>
                    )}
                  </div>

                  {/* Live Grade Badge */}
                  <div className="flex-shrink-0">
                    {activeCourse.isExcluded ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-rose-950/70 text-rose-300 border border-rose-500/30">
                        Excluded
                      </span>
                    ) : isActiveCourseUnentered ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium border border-white/10 bg-obsidian-850 text-slate-400">
                        Awaiting
                      </span>
                    ) : (
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold font-mono border ${
                        GRADE_COLORS[activeResult.predictedGrade]?.bg || 'bg-obsidian-850'
                      } ${GRADE_COLORS[activeResult.predictedGrade]?.text || 'text-cyan-300'} ${
                        GRADE_COLORS[activeResult.predictedGrade]?.border || 'border-cyan-500/30'
                      }`}>
                        {activeResult.predictedGrade} ({activeResult.gradePoint} GP)
                      </span>
                    )}
                  </div>
                </div>

                {/* Row 2: Subject Title */}
                <h3 className="text-base font-bold text-white leading-snug">
                  {activeCourse.name}
                </h3>

                {/* Row 3: Action Strip (Config, Swap, Exclude + Total Score) */}
                <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {onOpenEditCourse && (
                      <div className="inline-flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onOpenEditCourse(activeCourse)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-mono font-semibold text-cyan-300 bg-cyan-950/60 border border-cyan-500/40 active:scale-95 touch-manipulation"
                        >
                          <Sliders className="w-2.5 h-2.5 text-cyan-400" />
                          <span>Config</span>
                        </button>
                        <MicroTooltip content="Config Scheme: Customize course name, code, credits, evaluation scheme, or custom internal/external marks splits." />
                      </div>
                    )}
                    {onOpenSwapSubject && (
                      <button
                        type="button"
                        onClick={() => onOpenSwapSubject(activeCourse)}
                        className="min-h-[40px] min-w-[44px] flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-[11px] font-mono font-semibold text-cyan-300 bg-cyan-950/40 border border-cyan-500/30 active:scale-95 touch-manipulation sm:min-h-0 sm:min-w-0 sm:px-2.5 sm:py-1 sm:text-[10px]"
                        title="Swap cross-class subject"
                      >
                        <ArrowLeftRight className="w-3 h-3 text-cyan-400 sm:w-2.5 sm:h-2.5" />
                        <span className="whitespace-nowrap">Swap</span>
                      </button>
                    )}
                    <div className="inline-flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onToggleCourseExcluded(activeCourse.id)}
                        className={`flex items-center gap-1 text-[10px] font-mono font-semibold px-2.5 py-1 rounded-lg border active:scale-95 touch-manipulation ${
                          activeCourse.isExcluded
                            ? 'bg-rose-950/60 text-rose-300 border-rose-500/40'
                            : 'bg-obsidian-800 text-slate-400 border-white/10'
                        }`}
                      >
                        {activeCourse.isExcluded ? <EyeOff className="w-2.5 h-2.5 text-rose-400" /> : <Eye className="w-2.5 h-2.5" />}
                        <span>{activeCourse.isExcluded ? 'Excluded' : 'Exclude'}</span>
                      </button>
                      <MicroTooltip content="Exclude Subject: Exclude this course from SGPA calculation (0 credits in SGPA) without clearing or losing entered marks." />
                    </div>
                  </div>

                  <span className="text-[11px] font-mono font-bold text-cyan-300 bg-obsidian-900 px-2 py-0.5 rounded-lg border border-white/5 flex-shrink-0">
                    {isActiveCourseUnentered ? '0.0/100' : `${activeResult.totalWeightedScore.toFixed(1)}/100`}
                  </span>
                </div>
              </div>

              {/* Desktop Subject Identity Header (>= 640px) */}
              <div className="hidden sm:flex items-start justify-between gap-3 pb-3 border-b border-white/10">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-white/[0.08] text-white border border-white/10">
                      {activeCourse.code}
                    </span>
                    <span className="text-xs font-mono font-bold text-cyan-300">
                      {activeCourse.credits.toFixed(1)} Credits
                    </span>
                    <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${
                      activeCourse.type === 'Hybrid'
                        ? 'bg-purple-950/60 text-purple-300 border-purple-500/30'
                        : activeCourse.type === 'ContinuousEvaluation'
                        ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30'
                        : activeCourse.type === 'Practical'
                        ? 'bg-amber-950/60 text-amber-300 border-amber-500/30'
                        : activeCourse.type === 'DirectGrade'
                        ? 'bg-indigo-950/60 text-indigo-300 border-indigo-500/30'
                        : 'bg-cyan-950/60 text-cyan-300 border-cyan-500/30'
                    }`}>
                      {activeCourse.type === 'Hybrid' ? `HYBRID ${Math.round(activeResult.maxInternalWeightage)}/${Math.round(activeCourse.externalWeightage)}` :
                       activeCourse.type === 'ContinuousEvaluation' ? '100% INTERNAL' :
                       activeCourse.type === 'Practical' ? `PRACTICAL ${Math.round(activeResult.maxInternalWeightage)}/${Math.round(activeCourse.externalWeightage)}` :
                       activeCourse.type === 'DirectGrade' ? 'DIRECT GRADE' : `THEORY ${Math.round(activeResult.maxInternalWeightage)}/${Math.round(activeCourse.externalWeightage)}`}
                    </span>
                    {activeCourse.credits >= 3.0 && (
                      <span className="text-[10px] font-semibold text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/40">
                        ⚡ Core Impact
                      </span>
                    )}

                    {/* Configure Subject Button */}
                    {onOpenEditCourse && (
                      <div className="inline-flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onOpenEditCourse(activeCourse)}
                          title="Configure subject evaluation scheme, name, code, credits, or custom weightage"
                          className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold text-cyan-300 hover:text-white bg-cyan-950/50 hover:bg-cyan-900/60 border border-cyan-500/30 transition-colors shadow-sm"
                        >
                          <Sliders className="w-2.5 h-2.5 text-cyan-400" />
                          <span>Config Scheme</span>
                        </button>
                        <MicroTooltip content="Config Scheme: Customize course name, code, credits, evaluation scheme, or custom internal/external marks splits." />
                      </div>
                    )}

                    {/* Swap Cross-Class Subject Button */}
                    {onOpenSwapSubject && (
                      <button
                        type="button"
                        onClick={() => onOpenSwapSubject(activeCourse)}
                        title="Swap this slot with another CSE subject across semesters or batches"
                        className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold text-cyan-300 hover:text-white bg-cyan-950/40 hover:bg-cyan-900/50 border border-cyan-500/30 transition-colors"
                      >
                        <ArrowLeftRight className="w-2.5 h-2.5 text-cyan-400" />
                        <span>Swap</span>
                      </button>
                    )}

                    {/* Inline Exclude / Include Pill (Merged into header on Desktop to save vertical space) */}
                    <button
                      type="button"
                      onClick={() => onToggleCourseExcluded(activeCourse.id)}
                      title={activeCourse.isExcluded ? "Include back into SGPA" : "Exclude this subject from SGPA (0 credits)"}
                      className={`flex items-center gap-1 text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-full transition-all border ${
                        activeCourse.isExcluded
                          ? 'bg-rose-950/60 text-rose-300 border-rose-500/40 hover:bg-rose-900/60'
                          : 'bg-obsidian-800 text-slate-400 border-white/10 hover:text-white'
                      }`}
                    >
                      {activeCourse.isExcluded ? <EyeOff className="w-2.5 h-2.5 text-rose-400" /> : <Eye className="w-2.5 h-2.5" />}
                      <span>{activeCourse.isExcluded ? 'Excluded' : 'In SGPA'}</span>
                    </button>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white leading-snug">
                    {activeCourse.name}
                  </h3>
                </div>

                {/* Live Predicted Grade for this card */}
                <div className="flex flex-col items-end flex-shrink-0">
                  {activeCourse.isExcluded ? (
                    <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-rose-950/70 text-rose-300 border border-rose-500/30">
                      Excluded (0 Cr)
                    </span>
                  ) : isActiveCourseUnentered ? (
                    <span className="px-3 py-1 rounded-full text-xs font-mono font-medium border border-white/10 bg-obsidian-850 text-slate-400">
                      Awaiting Marks
                    </span>
                  ) : (
                    <span className={`px-3 py-1 rounded-full text-sm font-extrabold font-mono border ${
                      GRADE_COLORS[activeResult.predictedGrade]?.bg || 'bg-obsidian-850'
                    } ${GRADE_COLORS[activeResult.predictedGrade]?.text || 'text-cyan-300'} ${
                      GRADE_COLORS[activeResult.predictedGrade]?.border || 'border-cyan-500/30'
                    } ${GRADE_COLORS[activeResult.predictedGrade]?.glow || ''}`}>
                      Grade {activeResult.predictedGrade} ({activeResult.gradePoint} GP)
                    </span>
                  )}
                  <span className="text-[10px] font-mono text-slate-400 mt-1">
                    {isActiveCourseUnentered ? '0.0 / 100 (Unentered)' : `Total: ${activeResult.totalWeightedScore.toFixed(1)} / 100`}
                  </span>
                </div>
              </div>

              {/* CARD BODY CONTENT: Side-by-Side 2 Columns on Desktop (Zero Vertical Scroll!) */}
              <div className={`my-2.5 ${activeCourse.type !== 'DirectGrade' ? 'grid grid-cols-1 md:grid-cols-2 gap-3 items-start' : 'space-y-3'}`}>

                {/* -------------------------------------------------------- */}
                {/* 2. INTERNAL MARKS ENTRY (Left Col on Desktop)            */}
                {/* -------------------------------------------------------- */}
                {activeCourse.type !== 'DirectGrade' && (
                  <div className="p-3 sm:p-3.5 rounded-xl bg-obsidian-850/70 border border-white/10 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                        <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Step 1: Your Internal Marks</span>
                        <MicroTooltip content="Internal Marks: Continuous internal evaluation (MSTs, Quizzes, Assignments, Attendance, Labs) weighted per syllabus." />
                      </span>
                      
         {/* Attendance + Regex Paste Controls */}
<div className="flex items-center gap-1.5 flex-shrink-0">

  {/* Attendance Toggle */}
  {attendanceComp && (
    <button
      type="button"
      onClick={() => onToggleAttendance(activeCourse.id, !hasFullAttendance)}
      className={`flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-[10px] sm:text-xs font-bold transition-all border active:scale-95 touch-manipulation whitespace-nowrap ${
        hasFullAttendance
          ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50'
          : 'bg-obsidian-800 text-slate-400 border-white/15 hover:border-emerald-500/40'
      }`}
      title={`Attendance credit: ${attendanceComp.rawMax} marks for ≥75% attendance`}
    >
      {hasFullAttendance && (
        <Check className="w-3 h-3 text-emerald-400" />
      )}
      <span>≥75% Attend. (+{attendanceComp.rawMax})</span>
    </button>
  )}

  {/* Regex Paste */}
  <div className="inline-flex items-center gap-1">
    <button
      type="button"
      onClick={() => setShowRegexBox(!showRegexBox)}
      className={`text-[10px] font-mono px-2 py-1 rounded-lg border transition-all flex items-center gap-1 whitespace-nowrap ${
        showRegexBox
          ? 'bg-cyan-950 text-cyan-300 border-cyan-500/50 shadow-[0_0_10px_rgba(6,182,212,0.3)]'
          : 'bg-white/[0.04] text-cyan-400 border-white/10 hover:border-cyan-500/30'
      }`}
      title="Paste copied marks from CUIMS portal"
    >
      <ClipboardPaste className="w-3 h-3 text-cyan-400" />
      <span>Paste CUIMS</span>
    </button>

    <MicroTooltip content="Paste CUIMS: Copy your subject marks table from CUIMS to auto-fill all components." />
  </div>

</div>
</div>
                    {/* Embedded Course Regex Paste Box */}
                    {showRegexBox && (
                      <CourseRegexPasteBox
                        course={activeCourse}
                        onApplyMarks={(updates) => {
                          onUpdateDirectInternal(activeCourse.id, undefined);
                          for (const u of updates) {
                            onUpdateComponentMarks(activeCourse.id, u.componentId, u.rawObtained);
                          }
                          setShowRegexBox(false);
                        }}
                        onClose={() => setShowRegexBox(false)}
                      />
                    )}
          

                    {/* Auto-Calculated / Direct Weighted Internal Box */}
                    <div className="flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-xl bg-obsidian-900 border border-white/5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-200 truncate">
                            {activeCourse.directInternalOverride !== undefined ? 'Direct Internal Total:' : 'Weighted Internal:'}
                          </span>
                          <MicroTooltip content="Auto-calculated from raw marks below. Or type directly if you already know your weighted total." />
                        </div>
                        <span className="text-[10px] sm:text-[11px] text-slate-400 font-mono block">
                          {activeCourse.directInternalOverride !== undefined ? `Manual override / ${activeResult.maxInternalWeightage.toFixed(1)}` : `Auto from marks below (Max ${activeResult.maxInternalWeightage.toFixed(1)})`}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <input
                          type="number"
                          min="0"
                          max={activeResult.maxInternalWeightage}
                          step="0.5"
                          inputMode="decimal"
                          value={activeResult.weightedInternalScore === 0 && activeCourse.directInternalOverride === undefined && activeCourse.components.every(c => c.rawObtained === 0) ? '' : activeResult.weightedInternalScore}
                          onChange={(e) => {
                            const raw = e.target.value;
                            if (raw === '') {
                              onUpdateDirectInternal(activeCourse.id, 0);
                            } else {
                              const val = parseFloat(raw);
                              onUpdateDirectInternal(activeCourse.id, isNaN(val) ? 0 : val);
                            }
                          }}
                          placeholder="0.0"
                          className="w-20 sm:w-24 px-2 sm:px-3 py-1.5 rounded-lg text-center num-input text-sm sm:text-base font-bold text-cyan-300 tracking-wide bg-obsidian-850 border border-white/10"
                        />
                        <span className="text-xs font-mono text-slate-400">/ {activeResult.maxInternalWeightage.toFixed(1)}</span>
                      </div>
                    </div>

                    {/* External Practical (Assumed) direct box for Hybrid / Practical courses */}
                    {pracEvalComp && (
                      <div className="flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-xl bg-purple-950/20 border border-purple-500/30">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-purple-300">
                              External Practical (Assumed)
                            </span>
                            <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-purple-950/80 text-purple-300 border border-purple-500/30">
                              {pracEvalComp.weightage} wt
                            </span>
                          </div>
                          <span className="text-[10px] sm:text-[11px] text-slate-400 font-mono block truncate">
                            {pracEvalComp.name} (kept visible for Regex Paste users)
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <input
                            type="number"
                            min="0"
                            max={pracEvalComp.rawMax}
                            step="0.5"
                            inputMode="decimal"
                            value={pracEvalComp.rawObtained === 0 ? '' : pracEvalComp.rawObtained}
                            onChange={(e) => {
                              onUpdateDirectInternal(activeCourse.id, undefined);
                              const raw = e.target.value;
                              onUpdateComponentMarks(activeCourse.id, pracEvalComp.id, raw === '' ? 0 : (parseFloat(raw) || 0));
                            }}
                            placeholder="0"
                            className="w-18 sm:w-20 px-2 py-1.5 rounded-lg text-center num-input text-sm sm:text-base font-bold text-purple-300 tracking-wide bg-obsidian-900 border border-purple-500/35 focus:border-purple-400 outline-none"
                          />
                          <span className="text-xs font-mono text-slate-400">/ {pracEvalComp.rawMax}</span>
                        </div>
                      </div>
                    )}

                    {/* Raw Component Marks Grid */}
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowDetailedComponents(!showDetailedComponents)}
                        className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold transition-colors flex items-center gap-1"
                      >
                        <span>
                          {showDetailedComponents
                            ? `▾ Raw Marks (${activeCourse.components.filter(c => !pracEvalComp || c.id !== pracEvalComp.id).length} items)`
                            : `▸ Show Raw Marks (${activeCourse.components.filter(c => !pracEvalComp || c.id !== pracEvalComp.id).length} items)`}
                        </span>
                      </button>

                      {showDetailedComponents && (
                        <div className="mt-2 pt-2 border-t border-white/5 grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-1">
                          {activeCourse.components
                            .filter(comp => !pracEvalComp || comp.id !== pracEvalComp.id)
                            .map(comp => {
                            const isAtt = comp.category === 'Attendance' || comp.name.toLowerCase().includes('attendance');
                            return (
                              <div
                                key={comp.id}
                                className="px-2.5 py-2 rounded-lg bg-obsidian-900 border border-white/5 flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <span className="text-slate-200 font-medium block truncate" title={comp.name}>{comp.name}</span>
                                  <span className="text-[10px] font-mono text-slate-500">
                                    Wt: {comp.weightage}
                                  </span>
                                </div>

                                {isAtt ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onUpdateDirectInternal(activeCourse.id, undefined);
                                      const isFull = comp.rawObtained >= comp.rawMax;
                                      onUpdateComponentMarks(activeCourse.id, comp.id, isFull ? 0 : comp.rawMax);
                                    }}
                                    className={`px-2 py-1 rounded text-[11px] font-mono font-bold border transition-all flex-shrink-0 ${
                                      comp.rawObtained >= comp.rawMax
                                        ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50'
                                        : 'bg-obsidian-800 text-slate-400 border-white/10'
                                    }`}
                                  >
                                    {comp.rawObtained >= comp.rawMax ? `✓ ${comp.rawMax}/${comp.rawMax}` : `0 / ${comp.rawMax}`}
                                  </button>
                                ) : (
                                  <div className="flex items-center gap-1 flex-shrink-0">
                                    <input
                                      type="number"
                                      min="0"
                                      max={comp.rawMax}
                                      step="0.5"
                                      inputMode="decimal"
                                      value={comp.rawObtained === 0 ? '' : comp.rawObtained}
                                      onChange={(e) => {
                                        onUpdateDirectInternal(activeCourse.id, undefined);
                                        const raw = e.target.value;
                                        onUpdateComponentMarks(activeCourse.id, comp.id, raw === '' ? 0 : (parseFloat(raw) || 0));
                                      }}
                                      placeholder="0"
                                      className="w-14 px-1.5 py-1 rounded text-center num-input text-xs font-bold text-slate-100"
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
                  </div>
                )}

                {/* -------------------------------------------------------- */}
                {/* 3. GROUP B (PE-5) DIRECT GRADE SELECTOR                  */}
                {/* -------------------------------------------------------- */}
                {activeCourse.type === 'DirectGrade' && (
                  <div className="p-4 rounded-xl bg-obsidian-850/70 border border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                        <span>Choose Your Expected Letter Grade for {activeCourse.code}:</span>
                        <MicroTooltip content="Direct Grade: For NPTEL MOOCs or pass/direct-evaluation courses, select your anticipated letter grade directly without entering raw numeric marks." />
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {gradePills.map(g => {
                        const isSelected = (activeCourse.directGrade || 'A') === g;
                        const gTheme = GRADE_COLORS[g];
                        return (
                          <button
                            key={g}
                            type="button"
                            onClick={() => onUpdateDirectGrade(activeCourse.id, g)}
                            className={`py-3 rounded-xl text-sm font-mono font-bold border transition-all ${
                              isSelected
                                ? `${gTheme.bg} ${gTheme.border} ${gTheme.text} ${gTheme.glow} ring-2 ring-cyan-400/40 scale-105`
                                : 'bg-obsidian-900 text-slate-400 border-white/5 hover:border-white/20'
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

                {/* -------------------------------------------------------- */}
                {/* 4. EXTERNAL EXAM TARGET SLIDER (Right Col on Desktop)    */}
                {/* -------------------------------------------------------- */}
                {activeCourse.type !== 'DirectGrade' && (
                  activeCourse.type === 'ContinuousEvaluation' || activeCourse.externalRawMax === 0 ? (
                    <div className="p-3 sm:p-3.5 rounded-xl bg-emerald-950/25 border border-emerald-500/25 text-xs space-y-1.5">
                      <div className="flex items-center gap-1.5 text-emerald-300 font-bold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                        <span>100% Continuous Internal Evaluation</span>
                        <MicroTooltip content="Continuous Evaluation: This subject has no end-term written exam; 100% of your grade comes from internal project milestones, lab records, and viva." />
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        No end-term written external exam. Course grade is calculated 100% from internal milestone reviews, practical projects, viva, and continuous assessments.
                      </p>
                    </div>
                  ) : (
                    <div className="p-3 sm:p-3.5 rounded-xl bg-obsidian-850/70 border border-white/10 space-y-2.5">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-bold text-slate-200 flex items-center gap-1.5 min-w-0">
                          <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                          <span className="truncate">
                            Step 2: {activeCourse.type === 'Practical' ? 'External Practical / Viva' : 'External Target'}
                          </span>
                        </span>
                        <div className="flex items-center gap-1 font-mono flex-shrink-0">
                          <input
                            type="number"
                            min="0"
                            max={activeCourse.externalRawMax}
                            step="0.5"
                            inputMode="decimal"
                            value={activeCourse.externalTargetScore === 0 ? '' : activeCourse.externalTargetScore}
                            onChange={(e) => {
                              const raw = e.target.value;
                              onUpdateExternal(activeCourse.id, raw === '' ? 0 : (parseFloat(raw) || 0));
                            }}
                            placeholder="0"
                            className="w-16 px-2 py-1 rounded text-center num-input text-xs font-bold text-cyan-400 bg-obsidian-900 border border-white/10"
                          />
                          <span className="text-slate-400 text-xs">/ {activeCourse.externalRawMax}</span>
                        </div>
                      </div>

                      {/* Range slider */}
                      <input
                        type="range"
                        min="0"
                        max={activeCourse.externalRawMax}
                        step="0.5"
                        value={activeCourse.externalTargetScore}
                        onChange={(e) => onUpdateExternal(activeCourse.id, parseFloat(e.target.value) || 0)}
                        className="w-full h-2.5 bg-obsidian-900 rounded-lg slider-tactile appearance-none border border-white/10"
                        style={{ touchAction: 'pan-y' }}
                      />

                      {/* Live Pass Floor & Next-Grade Nudge / Ceiling Insight */}
                      {(() => {
                        const insight = getCourseExamInsight(activeCourse, activeResult, totalGradedCredits);
                        if (!insight.passAlert && !insight.nudge && !insight.ceiling && !insight.isTopTier) {
                          return (
                            <div className="text-[11px] font-mono text-slate-400 flex items-center justify-between gap-2">
                              <span className="truncate">
                                {isActiveCourseUnentered ? 'Enter internals or slide to simulate' : 'Enter internal marks to unlock targets'}
                              </span>
                              <span className="text-slate-500 text-[10px] flex-shrink-0">{activeCourse.externalName.split('/')[0].trim()}</span>
                            </div>
                          );
                        }
                        return (
                          <div className="space-y-1.5">
                            {insight.passAlert && (
                              insight.passAlert.possible ? (
                                <button
                                  type="button"
                                  onClick={() => onUpdateExternal(activeCourse.id, insight.passAlert!.neededRaw)}
                                  className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] font-mono font-semibold flex items-center justify-between gap-2 transition-all active:scale-[0.99] ${
                                    insight.passAlert.urgent
                                      ? 'bg-rose-950/50 border-rose-500/40 text-rose-200 hover:bg-rose-900/50'
                                      : 'bg-amber-950/40 border-amber-500/35 text-amber-200 hover:bg-amber-900/40'
                                  }`}
                                >
                                  <span className="flex items-center gap-1.5 truncate">
                                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                                    <span>Need {insight.passAlert.neededRaw}/{activeCourse.externalRawMax} to pass</span>
                                  </span>
                                  <span className="text-[10px] uppercase opacity-80 flex-shrink-0">Tap</span>
                                </button>
                              ) : (
                                <div className="w-full px-2.5 py-1.5 rounded-lg bg-rose-950/60 border border-rose-500/45 text-rose-200 text-[11px] font-mono font-semibold flex items-center gap-1.5">
                                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
                                  <span>Red zone: Even {activeCourse.externalRawMax}/{activeCourse.externalRawMax} stays &lt; 40</span>
                                </div>
                              )
                            )}

                            {insight.nudge && (
                              <button
                                type="button"
                                onClick={() => onUpdateExternal(activeCourse.id, insight.nudge!.requiredExternalRaw)}
                                className="w-full px-2.5 py-1.5 rounded-lg bg-cyan-950/45 hover:bg-cyan-900/50 border border-cyan-500/35 text-[11px] font-mono text-cyan-200 flex items-center justify-between gap-2 transition-all active:scale-[0.99]"
                              >
                                <span className="flex items-center gap-1.5 truncate">
                                  <ArrowUpRight className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                                  <span>
                                    +{insight.nudge.deltaRaw} ext → <strong>{insight.nudge.nextGrade}</strong>
                                  </span>
                                </span>
                                {insight.nudge.sgpaBoost > 0 && (
                                  <span className="text-emerald-300 font-bold flex-shrink-0">
                                    +{insight.nudge.sgpaBoost.toFixed(2)} SGPA
                                  </span>
                                )}
                              </button>
                            )}

                            {insight.ceiling && (
                              <div className="w-full px-2.5 py-1.5 rounded-lg bg-amber-950/35 border border-amber-500/30 text-[11px] font-mono text-amber-200 flex items-center justify-between gap-2">
                                <span className="truncate">
                                  Max {insight.ceiling.maxGrade} • Even {activeCourse.externalRawMax}/{activeCourse.externalRawMax} stays {insight.ceiling.maxGrade}
                                </span>
                                <span className="text-slate-500 text-[10px] flex-shrink-0">{activeCourse.externalName.split('/')[0].trim()}</span>
                              </div>
                            )}

                            {insight.isTopTier && (
                              <div className="w-full px-2.5 py-1.5 rounded-lg bg-emerald-950/35 border border-emerald-500/30 text-[11px] font-mono text-emerald-300 flex items-center justify-between gap-2">
                                <span className="flex items-center gap-1.5">
                                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                                  <span>Top A+ tier reached ({activeResult.gradeCutoffs['A+']}+)</span>
                                </span>
                                <span className="text-slate-500 text-[10px] flex-shrink-0">{activeCourse.externalName.split('/')[0].trim()}</span>
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Snap Feedback Toast */}
                      {snapFeedback && (
                        <div className="p-2 rounded-lg bg-cyan-950/80 border border-cyan-400/50 text-cyan-200 text-xs font-mono flex items-center gap-2 animate-fadeIn">
                          <Check className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                          <span className="truncate">{snapFeedback}</span>
                        </div>
                      )}

                      {/* ON-DEMAND COLLAPSED TOGGLE BUTTONS (Hidden until user clicks!) */}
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
                              Snapper (Max {determineGrade(Math.min(100, activeResult.weightedInternalScore + activeResult.maxExternalWeightage), activeResult.gradeCutoffs)})
                            </span>
                          </span>
                          <span className="text-[10px] text-cyan-400 flex-shrink-0">
                            {showGradeUnlocker ? '▲' : '▼'}
                          </span>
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
                            <span className="truncate">
                              Cutoffs ({activeCourse.customCutoffs ? 'Custom' : curveMode})
                            </span>
                          </span>
                          <span className="text-[10px] text-indigo-400 flex-shrink-0">
                            {showCutoffInspector ? '▲' : '▼'}
                          </span>
                        </button>
                      </div>
                    </div>
                  )
                )}

              </div>

              {/* ============================================================ */}
              {/* ON-DEMAND FULL-WIDTH DRAWERS (SHARED SNAPPER & CUTOFF STUDIO)*/}
              {/* ============================================================ */}
              {activeCourse.type !== 'DirectGrade' && activeCourse.externalRawMax > 0 && showGradeUnlocker && (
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
                    course={activeCourse}
                    result={activeResult}
                    onUpdateExternal={onUpdateExternal}
                    onSnapFeedback={(msg) => {
                      setSnapFeedback(msg);
                      setTimeout(() => setSnapFeedback(null), 2500);
                    }}
                    compact
                  />
                </div>
              )}

              {activeCourse.type !== 'DirectGrade' && activeCourse.externalRawMax > 0 && showCutoffInspector && (
                <div className="mb-2.5 p-3 rounded-xl bg-obsidian-900/95 border border-indigo-500/25 space-y-2 animate-fadeIn">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-200 flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Cutoff Studio ({activeCourse.code})</span>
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
                    course={activeCourse}
                    result={activeResult}
                    globalCutoffs={globalCutoffs || CURVE_PRESETS.standard}
                    curveMode={curveMode}
                    onSaveCustomCutoffs={onSaveCustomCutoffs || (() => {})}
                    compact
                  />
                </div>
              )}

              {/* CARD FOOTER CONTROLS: Direct Hub-and-Spoke Actions */}
              <div className="pt-3 border-t border-white/10 space-y-2 sm:space-y-0">
                {/* Mobile Controls (< 640px) */}
                <div className="sm:hidden space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleJumpToStep(0)}
                      className="flex-1 py-3 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-200 text-xs font-bold border border-white/10 transition-colors flex items-center justify-center gap-1.5 active:scale-95 touch-manipulation"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Pick Another</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleEnterMissionControl}
                      className="flex-[1.5] py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-xs font-extrabold shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-all flex items-center justify-center gap-1.5 active:scale-95 touch-manipulation"
                    >
                      <span>Go to Dashboard</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSingleSubjectModal(true)}
                      className="flex-1 py-2 rounded-xl bg-cyan-950/60 text-cyan-300 text-[11px] font-semibold border border-cyan-500/30 flex items-center justify-center gap-1 active:scale-95"
                    >
                      <Sparkles className="w-3 h-3 text-cyan-400" />
                      <span>Subject Report</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleJumpToStep(celebrationStep)}
                      className="flex-1 py-2 rounded-xl bg-obsidian-850 text-slate-300 text-[11px] font-semibold border border-white/10 flex items-center justify-center active:scale-95"
                    >
                      <span>Summary Deck</span>
                    </button>
                  </div>
                </div>

                {/* Desktop Controls (>= 640px) */}
                <div className="hidden sm:flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleJumpToStep(0)}
                    className="px-3.5 py-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-200 text-xs font-semibold border border-white/10 transition-colors flex items-center gap-1.5 active:scale-95"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Pick Another Subject</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSingleSubjectModal(true)}
                      className="px-3 py-2 rounded-xl bg-cyan-950/60 hover:bg-cyan-900/60 text-cyan-300 hover:text-white text-xs font-semibold border border-cyan-500/40 transition-all flex items-center gap-1.5 active:scale-95"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Subject Report</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleEnterMissionControl}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-xs font-bold shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-all flex items-center gap-1.5 active:scale-95"
                    >
                      <span>Go to Dashboard</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ============================================================ */}
          {/* CELEBRATION & SEMESTER V FLIGHT PLAN                         */}
          {/* ============================================================ */}
          {currentStep === celebrationStep && (
            <motion.div
              key="celebration-summary"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="glass-card rounded-2xl p-3.5 sm:p-7 border border-white/15 shadow-2xl text-center relative overflow-hidden"
            >
              <div className="absolute top-0 center w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2" />

              <div className="space-y-2 mb-6">
                <div className="inline-flex p-3 rounded-2xl bg-gradient-to-br from-emerald-500/20 via-cyan-500/20 to-indigo-500/20 border border-emerald-500/30 text-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.3)]">
                  <Award className="w-8 h-8" />
                </div>
                <h2 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Your Semester {semMeta.roman} Flight Plan is Ready!
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
                  All {totalCourseSteps} subjects for {currentSemester === 5 ? currentTrack.name : `${semMeta.title} (Batch '${batchYear})`} are calibrated with your marks and targets.
                </p>
              </div>

              {/* Giant SGPA Hero Card */}
              <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-br from-obsidian-900 via-obsidian-850 to-cyan-950/40 border border-cyan-500/30 shadow-[0_0_30px_rgba(6,182,212,0.2)] mb-6">
                <span className="text-xs font-mono uppercase tracking-widest text-slate-400 block mb-1">
                  Projected Semester {semMeta.roman} SGPA
                </span>
                <div className="text-5xl sm:text-7xl font-extrabold font-mono text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-emerald-400 to-indigo-300">
                  {liveSgpa > 0 ? liveSgpa.toFixed(2) : '0.00'}
                </div>
                <div className="mt-3 flex items-center justify-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-mono font-bold border ${
                    liveSgpa >= 9.0 
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-500/40' 
                      : liveSgpa >= 8.0 
                      ? 'bg-cyan-950 text-cyan-300 border-cyan-500/40' 
                      : 'bg-indigo-950 text-indigo-300 border-indigo-500/40'
                  }`}>
                    {liveSgpa >= 9.0 ? '🌟 University Merit Class (9.0+)' : liveSgpa >= 8.0 ? 'Distinction Class (8.0+)' : 'First Division Standing'}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    • {totalGradedCredits.toFixed(1)} Graded Credits
                  </span>
                </div>
              </div>

              {/* Quick Course Grade Grid Summary */}
              <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 gap-2 text-left mb-6">
                {orderedCourses.map(c => {
                  const r = results[c.id];
                  if (!r) return null;
                  return (
                    <div key={c.id} className="p-2 rounded-lg bg-obsidian-900 border border-white/5 flex flex-col justify-between">
                      <span className="text-[10px] font-mono text-slate-400 truncate">{c.code}</span>
                      <div className="text-xs font-bold text-white mt-1">
                        {c.isExcluded ? (
                          <span className="text-rose-400">Excl</span>
                        ) : (c.type === 'DirectGrade' ? !c.directGrade : r.totalWeightedScore === 0) ? (
                          <span className="text-slate-400 font-mono text-[11px]">Pending</span>
                        ) : (
                          <span className="text-cyan-300 font-mono">
                            {r.predictedGrade} ({r.gradePoint})
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Developer Motivation & Feedback Card */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-rose-950/40 via-purple-950/30 to-indigo-950/40 border border-rose-500/30 shadow-[0_0_20px_rgba(244,63,94,0.15)] flex flex-col sm:flex-row items-center justify-between gap-3 text-left mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.3)] flex-shrink-0">
                    <Heart className="w-5 h-5 text-rose-400 fill-rose-500 animate-pulse" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-bold text-white">Did GradePulse help you plan your semester?</h4>
                      {globalHearts && globalHearts > 0 ? (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/35 tabular-nums">
                          {globalHearts.toLocaleString()} Hearts
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-slate-400">Tap a quick heart or send 1-tap feedback to Anuj!</p>
                  </div>
                </div>
                {onOpenFeedback && (
                  <button
                    type="button"
                    onClick={onOpenFeedback}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-400 hover:to-pink-500 text-white font-bold text-xs shadow-[0_0_15px_rgba(244,63,94,0.3)] flex items-center gap-1.5 transition-all whitespace-nowrap active:scale-95 flex-shrink-0 cursor-pointer"
                  >
                    <Heart className="w-3.5 h-3.5 fill-white" />
                    <span>Send Love & Feedback</span>
                  </button>
                )}
              </div>

              {/* Final Actions */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleEnterMissionControl}
                  className="w-full sm:w-auto px-8 py-3 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-violet-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-sm font-extrabold shadow-[0_0_25px_rgba(6,182,212,0.4)] flex items-center justify-center gap-2 transition-all active:scale-95 touch-manipulation cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-cyan-200" />
                  <span>Enter Mission Control Dashboard 🚀</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleJumpToStep(0)}
                  className="w-full sm:w-auto px-4 py-3 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-300 hover:text-white text-xs font-semibold border border-white/10 transition-colors"
                >
                  ← Pick Another Subject
                </button>
              </div>

            </motion.div>
          )}

        </AnimatePresence>
      </div>

      {/* ============================================================== */}
      {/* 3. BOTTOM HELPER HINT                                          */}
      {/* ============================================================== */}
      <div className="w-full max-w-2xl mx-auto flex items-center justify-between text-[11px] font-mono text-slate-500 px-2 py-1">
        <span className="hidden sm:inline">Use ← and → arrow keys to navigate cards</span>
        <span>Chandigarh University • CSE Batch Academic Simulator</span>
      </div>

      {/* Shared Creator Footer visible directly on the initial setup flow */}
      <div className="-mx-2 sm:-mx-5 -mb-2 sm:-mb-3 mt-3">
        <CreatorFooter
          globalHearts={globalHearts}
          onOpenFeedback={onOpenFeedback}
          variant="wizard"
        />
      </div>

      {/* ============================================================== */}
      {/* 4. SINGLE SUBJECT RESULT & QUICK EXIT MODAL (Portaled to body) */}
      {/* ============================================================== */}
      {showSingleSubjectModal && activeCourse && activeResult && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[120] bg-obsidian-950/90 backdrop-blur-md flex flex-col justify-end sm:justify-center p-0 sm:p-4 animate-fadeIn select-none">
          {/* Backdrop dismiss click */}
          <div className="absolute inset-0" onClick={() => setShowSingleSubjectModal(false)} />

          {/* Modal Container: Native Sheet on mobile, centered card on desktop */}
          <div className="relative w-full max-w-lg bg-obsidian-900 border-t sm:border border-cyan-500/30 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[88vh] mx-auto z-10">
            
            {/* Mobile Sheet Grab Handle */}
            <div className="sm:hidden w-12 h-1 bg-white/20 rounded-full mx-auto my-2 flex-shrink-0" />

            {/* Sticky Modal Header */}
            <div className="flex-shrink-0 flex items-start justify-between px-4 py-3 sm:p-4 border-b border-white/10 gap-2 bg-obsidian-900/95">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-mono text-xs font-bold text-cyan-400 px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-800/60">
                    {activeCourse.code}
                  </span>
                  <span className="text-xs font-mono text-slate-300">
                    {activeCourse.credits.toFixed(1)} Credits
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 uppercase px-1.5 py-0.5 rounded bg-white/5 border border-white/10">
                    {activeCourse.type}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-white leading-snug line-clamp-1">
                  {activeCourse.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSingleSubjectModal(false)}
                aria-label="Close report modal"
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors flex-shrink-0 active:scale-95"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sub-Tabs Selector if Course has Assessment Components */}
            {activeCourse.components.length > 0 && activeCourse.type !== 'DirectGrade' && (
              <div className="flex-shrink-0 flex items-center border-b border-white/10 bg-obsidian-950/60 px-4 pt-1 gap-4 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setSingleSubjectTab('summary')}
                  className={`pb-2 border-b-2 transition-all font-semibold ${
                    singleSubjectTab === 'summary'
                      ? 'border-cyan-400 text-cyan-300'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Grade & Target Report
                </button>
                <button
                  type="button"
                  onClick={() => setSingleSubjectTab('breakdown')}
                  className={`pb-2 border-b-2 transition-all font-semibold flex items-center gap-1.5 ${
                    singleSubjectTab === 'breakdown'
                      ? 'border-cyan-400 text-cyan-300'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>Assessment Breakdown</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-white/10 text-slate-300">
                    {activeCourse.components.length}
                  </span>
                </button>
              </div>
            )}

            {/* Scrollable Modal Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 overscroll-contain">
              {singleSubjectTab === 'summary' || activeCourse.type === 'DirectGrade' || activeCourse.components.length === 0 ? (
                <>
                  {/* Hero Grade Card */}
                  <div className="p-3.5 sm:p-4 rounded-xl bg-gradient-to-br from-obsidian-850 to-obsidian-800 border border-cyan-500/20 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block mb-0.5">
                        Predicted Grade & SGPA Impact
                      </span>
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className={`text-2xl sm:text-3xl font-extrabold font-mono ${
                          isActiveCourseUnentered
                            ? GRADE_COLORS['PENDING'].text
                            : GRADE_COLORS[activeResult.predictedGrade]?.text || 'text-cyan-300'
                        }`}>
                          {isActiveCourseUnentered ? 'Pending' : `Grade ${activeResult.predictedGrade}`}
                        </span>
                        <span className="text-xs font-mono text-slate-300 font-semibold">
                          ({isActiveCourseUnentered ? '--' : activeResult.gradePoint} Grade Points)
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400 mt-1 block">
                        {isActiveCourseUnentered ? (
                          'Enter marks to calculate SGPA contribution'
                        ) : (
                          <>Contributes <strong className="text-cyan-300">{(activeCourse.credits * activeResult.gradePoint).toFixed(1)}</strong> Credit Points to SGPA</>
                        )}
                      </span>
                    </div>

                    <div className={`w-13 h-13 sm:w-14 sm:h-14 rounded-2xl flex flex-col items-center justify-center font-mono font-bold text-xl flex-shrink-0 border ${
                      isActiveCourseUnentered
                        ? `${GRADE_COLORS['PENDING'].bg} ${GRADE_COLORS['PENDING'].border} ${GRADE_COLORS['PENDING'].text}`
                        : `${GRADE_COLORS[activeResult.predictedGrade]?.bg || 'bg-obsidian-850'} ${GRADE_COLORS[activeResult.predictedGrade]?.border || 'border-cyan-500/40'} ${GRADE_COLORS[activeResult.predictedGrade]?.text || 'text-cyan-300'} ${GRADE_COLORS[activeResult.predictedGrade]?.glow || ''}`
                    }`}>
                      {isActiveCourseUnentered ? '—' : activeResult.predictedGrade}
                    </div>
                  </div>

                  {/* Marks Breakdown Grid */}
                  {activeCourse.type !== 'DirectGrade' ? (
                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="p-2 sm:p-2.5 rounded-xl bg-obsidian-850 border border-white/5">
                        <span className="text-[10px] font-mono text-slate-400 block">Total Score</span>
                        <span className="text-sm sm:text-base font-bold font-mono text-white">
                          {activeResult.totalWeightedScore.toFixed(1)}
                        </span>
                        <span className="text-[10px] text-slate-500 block">/ 100.0</span>
                      </div>
                      <div className="p-2 sm:p-2.5 rounded-xl bg-obsidian-850 border border-white/5">
                        <span className="text-[10px] font-mono text-slate-400 block">Internal</span>
                        <span className="text-sm sm:text-base font-bold font-mono text-cyan-300">
                          {activeResult.weightedInternalScore.toFixed(1)}
                        </span>
                        <span className="text-[10px] text-slate-500 block">/ {activeResult.maxInternalWeightage} wt</span>
                      </div>
                      <div className="p-2 sm:p-2.5 rounded-xl bg-obsidian-850 border border-white/5">
                        <span className="text-[10px] font-mono text-slate-400 block">External Target</span>
                        <span className="text-sm sm:text-base font-bold font-mono text-indigo-300">
                          {activeCourse.externalTargetScore}
                        </span>
                        <span className="text-[10px] text-slate-500 block">/ {activeCourse.externalRawMax} raw</span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-xs flex items-center justify-between">
                      <span className="text-indigo-200">
                        Direct Letter Grade evaluation (MOOC / NPTEL transfer)
                      </span>
                      <span className="font-mono text-cyan-300 font-bold">
                        {activeResult.gradePoint} GP
                      </span>
                    </div>
                  )}

                  {/* Target Roadmap Strip */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Cohort Grade Roadmap:</span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 sm:hidden">
                        Swipe ⇄
                      </span>
                    </div>
                    <div className="flex gap-1.5 overflow-x-auto pb-1.5 sm:pb-0 no-scrollbar snap-x sm:grid sm:grid-cols-7 sm:gap-1.5">
                      {activeResult.targetRequirements.map(req => {
                        const isCurrent = activeResult.predictedGrade === req.grade;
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
                            <div className="text-[9px] text-slate-400">≥{activeResult.gradeCutoffs[req.grade]}</div>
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
                      if (isActiveCourseUnentered) {
                        return (
                          <span className="text-slate-400 flex items-center gap-1.5">
                            <Target className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                            <span>Enter internal or external marks to unlock pass floor and grade targets.</span>
                          </span>
                        );
                      }
                      const insight = getCourseExamInsight(activeCourse, activeResult, totalGradedCredits);
                      if (insight.passAlert) {
                        return (
                          <span className="text-rose-400 flex items-center gap-1.5 font-medium">
                            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                            <span>
                              {insight.passAlert.possible
                                ? `Need at least ${insight.passAlert.neededRaw}/${activeCourse.externalRawMax} in external to clear course.`
                                : `Red zone: Even ${activeCourse.externalRawMax}/${activeCourse.externalRawMax} stays below 40.`}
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
                            <span>Max {insight.ceiling.maxGrade}: Even {activeCourse.externalRawMax}/{activeCourse.externalRawMax} stays {insight.ceiling.maxGrade}.</span>
                          </span>
                        );
                      }
                      if (activeResult.predictedGrade === 'A+') {
                        return (
                          <span className="text-emerald-400 flex items-center gap-1.5 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                            <span>Top A+ tier reached ({activeResult.gradeCutoffs['A+']}+).</span>
                          </span>
                        );
                      }
                      return (
                        <span className="text-slate-300 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                          <span>Predicted Grade: <strong>{activeResult.predictedGrade}</strong></span>
                        </span>
                      );
                    })()}
                  </div>
                </>
              ) : (
                /* TAB 2: Assessment Breakdown */
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-400 pb-1 border-b border-white/5">
                    <span>Assessment Component</span>
                    <span>Raw / Max (Weightage)</span>
                  </div>
                  {activeCourse.components.map(comp => {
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
                            <span className="font-semibold text-slate-200 truncate">
                              {comp.name}
                            </span>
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
                            {comp.rawObtained} <span className="text-[10px] text-slate-500 font-normal">/ {comp.rawMax}</span>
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
                      {activeResult.weightedInternalScore.toFixed(1)} / {activeResult.maxInternalWeightage.toFixed(1)} wt
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Footer Modal Actions */}
            <div className="flex-shrink-0 p-3 sm:p-4 bg-obsidian-950/95 backdrop-blur-md border-t border-white/10 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setShowSingleSubjectModal(false);
                  onComplete();
                  setTimeout(() => {
                    document.getElementById(`course-${activeCourse.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }, 150);
                }}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-xs sm:text-sm shadow-[0_0_15px_rgba(6,182,212,0.3)] flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98"
              >
                <Sparkles className="w-4 h-4" />
                <span>Finish & View This Subject on Dashboard 🚀</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowSingleSubjectModal(false);
                    handleJumpToStep(0);
                  }}
                  className="flex-1 min-h-[38px] py-2 px-3 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-200 text-xs font-semibold border border-white/10 transition-colors"
                >
                  ← Pick Another Subject
                </button>
                <button
                  type="button"
                  onClick={() => setShowSingleSubjectModal(false)}
                  className="flex-1 min-h-[38px] py-2 px-3 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-slate-400 hover:text-slate-200 text-xs font-semibold border border-white/10 transition-colors"
                >
                  Keep Editing
                </button>
              </div>
            </div>

          </div>
        </div>,
        document.body
      )}

    </div>
  );
};
