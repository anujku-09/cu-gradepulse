import React, { useState, useMemo, useEffect, useRef } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  BatchYear,
  Course,
  CourseResult,
  GradeLevel,
  CurveMode,
  GradeCutoffs,
  CohortTrackId,
  CourseType,
  SemesterId,
} from '../types';
import { COHORT_TRACKS_INFO } from '../data/courses';
import { SEMESTER_METADATA } from '../data/cseCatalog';
import { CreatorFooter } from './CreatorFooter';
import { isCourseEntered } from './wizard/wizardUtils';
import { WizardHeader } from './wizard/WizardHeader';
import { WizardSemesterGate } from './wizard/WizardSemesterGate';
import { WizardSubjectHub } from './wizard/WizardSubjectHub';
import { WizardSubjectCard } from './wizard/WizardSubjectCard';
import { WizardFlightPlanSummary } from './wizard/WizardFlightPlanSummary';
import { WizardSubjectReportModal } from './wizard/WizardSubjectReportModal';

export interface SemesterSetupWizardProps {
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
  onLockGrade?: (courseId: string, grade: GradeLevel | undefined) => void;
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
  onCurveChange,
  onOpenCutoffModal,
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
  onOpenAddSubject,
  onDeleteCourse,
  globalCutoffs,
  onSaveCustomCutoffs,
  onOpenFeedback,
  globalHearts,
  onComplete,
}) => {
  const semMeta = SEMESTER_METADATA[currentSemester];
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [showSingleSubjectModal, setShowSingleSubjectModal] = useState(false);

  const isSemEntryGate = currentStep === 0 && !hasPickedSemester;
  const currentTrack =
    COHORT_TRACKS_INFO.find((t) => t.id === currentTrackId) || COHORT_TRACKS_INFO[0];

  // Ordered list: High-credit Core subjects first, followed by Electives & Soft Skills
  const orderedCourses = useMemo(() => {
    const orderWeight = (c: Course) => {
      if (c.group === 'A' && c.credits >= 3) return 1;
      if (c.group === 'A') return 2;
      if (c.group === 'B') return 3;
      return 4;
    };
    return [...courses].sort((a, b) => orderWeight(a) - orderWeight(b));
  }, [courses]);

  const totalCourseSteps = orderedCourses.length;
  const celebrationStep = totalCourseSteps + 1;

  // Guard step index if courses shrink after deleting or switching semesters
  useEffect(() => {
    if (currentStep > celebrationStep) {
      setCurrentStep(0);
    }
  }, [currentStep, celebrationStep]);

  const handleJumpToStep = (targetStep: number) => {
    setDirection(targetStep >= currentStep ? 1 : -1);
    setCurrentStep(targetStep);
    setShowSingleSubjectModal(false);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  };

  // Always reset scroll to top when switching subjects, gate, or reopening wizard
  useEffect(() => {
    if (!isOpen) return;
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    const rafId = requestAnimationFrame(() => {
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    });
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, currentStep, hasPickedSemester]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showSingleSubjectModal) {
          setShowSingleSubjectModal(false);
        } else {
          onClose();
        }
      } else if (e.key === 'ArrowRight' && currentStep < celebrationStep && !isSemEntryGate) {
        setDirection(1);
        setCurrentStep((prev) => prev + 1);
        setShowSingleSubjectModal(false);
      } else if (e.key === 'ArrowLeft' && currentStep > 0) {
        setDirection(-1);
        setCurrentStep((prev) => prev - 1);
        setShowSingleSubjectModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentStep, celebrationStep, isSemEntryGate, showSingleSubjectModal, onClose]);

  // Trigger confetti on reaching Flight Plan summary
  useEffect(() => {
    if (isOpen && currentStep === celebrationStep) {
      try {
        confetti({
          particleCount: 80,
          spread: 80,
          origin: { y: 0.55 },
          colors: ['#06b6d4', '#6366f1', '#10b981', '#f59e0b', '#ec4899'],
        });
      } catch (e) {}
    }
  }, [isOpen, currentStep, celebrationStep]);

  if (!isOpen) return null;

  const activeCourse =
    currentStep >= 1 && currentStep <= totalCourseSteps ? orderedCourses[currentStep - 1] : null;
  const activeResult = activeCourse ? results[activeCourse.id] : null;

  const configuredCoursesCount = courses.filter((c) => isCourseEntered(c, results[c.id])).length;

  const handleEnterMissionControl = () => {
    try {
      confetti({
        particleCount: 100,
        spread: 100,
        origin: { y: 0.6 },
        colors: ['#06b6d4', '#6366f1', '#10b981', '#f59e0b'],
      });
    } catch (e) {}
    onComplete();
  };

  const handleSkipToDashboard = () => {
    onComplete();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      ref={scrollContainerRef}
      className="fixed top-14 sm:top-16 inset-x-0 bottom-0 z-40 overflow-y-auto overflow-x-hidden bg-obsidian-950/95 backdrop-blur-xl flex flex-col px-2 pb-2 pt-0 sm:px-5 sm:py-3 animate-fadeIn select-none"
    >
      <WizardHeader
        currentStep={currentStep}
        celebrationStep={celebrationStep}
        totalCourseSteps={totalCourseSteps}
        isSemEntryGate={isSemEntryGate}
        orderedCourses={orderedCourses}
        results={results}
        activeCourse={activeCourse}
        liveSgpa={liveSgpa}
        curveMode={curveMode}
        currentSemester={currentSemester}
        batchYear={batchYear}
        semMeta={semMeta}
        trackName={currentTrack.name}
        onJumpToStep={handleJumpToStep}
        onCurveChange={onCurveChange}
        onOpenCutoffModal={onOpenCutoffModal}
        onSkipToDashboard={handleSkipToDashboard}
      />

      {/* Animated Card Stack with Left/Right Quick Navigation Icons */}
      <div className="w-full max-w-5xl mx-auto flex-1 flex items-center justify-center gap-2 sm:gap-3 py-0.5 sm:py-1 relative">
        <button
          type="button"
          onClick={() => handleJumpToStep(Math.max(0, currentStep - 1))}
          disabled={isSemEntryGate || currentStep <= 0}
          aria-label="Previous card"
          title="Previous"
          className={`flex items-center justify-center rounded-full border backdrop-blur-md transition-all touch-manipulation flex-shrink-0 z-30 absolute left-0.5 top-1/2 -translate-y-1/2 w-7 h-7 sm:static sm:translate-y-0 sm:w-9 sm:h-9 ${
            isSemEntryGate || currentStep <= 0
              ? 'opacity-0 pointer-events-none border-transparent'
              : 'bg-obsidian-950/85 hover:bg-obsidian-800 border-white/15 hover:border-cyan-400/50 text-slate-400 hover:text-cyan-300 shadow-lg active:scale-90'
          }`}
        >
          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <div className="w-full max-w-4xl min-w-0">
          <AnimatePresence
            mode="wait"
            custom={direction}
            onExitComplete={() => scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' })}
          >
            {currentStep === 0 && isSemEntryGate && (
              <WizardSemesterGate direction={direction} onSelectSemester={onSelectSemester} />
            )}

            {currentStep === 0 && !isSemEntryGate && (
              <WizardSubjectHub
                direction={direction}
                orderedCourses={orderedCourses}
                results={results}
                liveSgpa={liveSgpa}
                configuredCoursesCount={configuredCoursesCount}
                celebrationStep={celebrationStep}
                batchYear={batchYear}
                currentSemester={currentSemester}
                currentTrackId={currentTrackId}
                semMeta={semMeta}
                onChangeSemesterPrompt={onChangeSemesterPrompt}
                onSelectBatch={onSelectBatch}
                onSelectSemester={onSelectSemester}
                onSelectTrack={onSelectTrack}
                onJumpToStep={handleJumpToStep}
                onSkipToDashboard={handleSkipToDashboard}
                onOpenSwapSubject={onOpenSwapSubject}
                onDeleteCourse={onDeleteCourse}
                onOpenAddSubject={onOpenAddSubject}
              />
            )}

            {currentStep >= 1 && currentStep <= totalCourseSteps && activeCourse && activeResult && (
              <WizardSubjectCard
                currentStep={currentStep}
                direction={direction}
                course={activeCourse}
                result={activeResult}
                totalGradedCredits={totalGradedCredits}
                curveMode={curveMode}
                globalCutoffs={globalCutoffs}
                celebrationStep={celebrationStep}
                onUpdateExternal={onUpdateExternal}
                onUpdateDirectGrade={onUpdateDirectGrade}
                onLockGrade={onLockGrade}
                onUpdateDirectInternal={onUpdateDirectInternal}
                onUpdateComponentMarks={onUpdateComponentMarks}
                onToggleCourseExcluded={onToggleCourseExcluded}
                onQuickPreset={onQuickPreset}
                onToggleAttendance={onToggleAttendance}
                onOpenEditCourse={onOpenEditCourse}
                onOpenSwapSubject={onOpenSwapSubject}
                onSaveCustomCutoffs={onSaveCustomCutoffs}
                onJumpToStep={handleJumpToStep}
                onEnterMissionControl={handleEnterMissionControl}
                onOpenSubjectReport={() => setShowSingleSubjectModal(true)}
              />
            )}

            {currentStep === celebrationStep && (
              <WizardFlightPlanSummary
                direction={direction}
                orderedCourses={orderedCourses}
                results={results}
                liveSgpa={liveSgpa}
                totalGradedCredits={totalGradedCredits}
                totalCourseSteps={totalCourseSteps}
                currentSemester={currentSemester}
                batchYear={batchYear}
                semMeta={semMeta}
                trackName={currentTrack.name}
                globalHearts={globalHearts}
                onOpenFeedback={onOpenFeedback}
                onEnterMissionControl={handleEnterMissionControl}
                onJumpToStep={handleJumpToStep}
              />
            )}
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={() => handleJumpToStep(Math.min(celebrationStep, currentStep + 1))}
          disabled={isSemEntryGate || currentStep >= celebrationStep}
          aria-label="Next card"
          title="Next"
          className={`flex items-center justify-center rounded-full border backdrop-blur-md transition-all touch-manipulation flex-shrink-0 z-30 absolute right-0.5 top-1/2 -translate-y-1/2 w-7 h-7 sm:static sm:translate-y-0 sm:w-9 sm:h-9 ${
            isSemEntryGate || currentStep >= celebrationStep
              ? 'opacity-0 pointer-events-none border-transparent'
              : 'bg-obsidian-950/85 hover:bg-obsidian-800 border-white/15 hover:border-cyan-400/50 text-slate-400 hover:text-cyan-300 shadow-lg active:scale-90'
          }`}
        >
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      </div>

      <div className="hidden sm:flex w-full max-w-2xl mx-auto items-center justify-between text-[10px] font-mono text-slate-500 px-2 py-0.5">
        <span>Use ← and → arrow keys to navigate cards</span>
        <span>Chandigarh University • CSE Academic Simulator</span>
      </div>

      <div className="-mx-2 sm:-mx-5 -mb-2 sm:-mb-3 mt-1">
        <CreatorFooter
          globalHearts={globalHearts}
          onOpenFeedback={onOpenFeedback}
          variant="wizard"
        />
      </div>

      {showSingleSubjectModal && activeCourse && activeResult && (
        <WizardSubjectReportModal
          course={activeCourse}
          result={activeResult}
          totalGradedCredits={totalGradedCredits}
          onClose={() => setShowSingleSubjectModal(false)}
          onFinishOnDashboard={() => {
            setShowSingleSubjectModal(false);
            onComplete();
            setTimeout(() => {
              document
                .getElementById(`course-${activeCourse.id}`)
                ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 150);
          }}
          onPickAnotherSubject={() => {
            setShowSingleSubjectModal(false);
            handleJumpToStep(0);
          }}
        />
      )}
    </div>
  );
};

export default SemesterSetupWizard;
