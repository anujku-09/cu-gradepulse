import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Plus, 
  RotateCcw, 
  Sparkles, 
  Sliders, 
  HelpCircle, 
  Filter, 
  Layers, 
  Grid, 
  CheckCircle,
  AlertTriangle,
  Zap,
  BookOpen,
  Search,
  ExternalLink,
  X
} from 'lucide-react';
import confetti from 'canvas-confetti';

import { BatchYear, Course, CourseType, CurveMode, GradeCutoffs, GradeLevel, SemesterCalculation, CohortTrackId, SemesterId } from './types';
import { 
  INITIAL_BLANK_COURSES, 
  SAMPLE_CSE_COURSES, 
  INITIAL_COURSES, 
  COHORT_TRACKS_INFO, 
  switchTrackPreservingMarks, 
  detectTrackFromCourses, 
  convertCourseMode 
} from './data/courses';
import {
  CatalogSubject,
  SEMESTER_METADATA,
  applyBatchYearToCourses,
  createCourseFromCatalog,
  getActiveBatches,
  getCoursesForSemester,
  getDefaultBatchForSemester,
  getDefaultPreviousCredits
} from './data/cseCatalog';
import { DetectedUnloadedCourse } from './utils/cuimsParser';
import { CURVE_PRESETS, calculateSemester, calculateCgpaForecast, getExternalInputMax } from './utils/gradeCalculations';

import { Navbar } from './components/Navbar';
import { MissionControlHeader } from './components/MissionControlHeader';
import { CourseBentoCard } from './components/CourseBentoCard';
import { CourseDetailModal } from './components/CourseDetailModal';
import { CgpaForecasterModal } from './components/CgpaForecasterModal';
import { CuimsSmartPasteModal } from './components/CuimsSmartPasteModal';
import { ScorecardExportModal } from './components/ScorecardExportModal';
import { GradeCutoffModal } from './components/GradeCutoffModal';
import { CommandPalette } from './components/CommandPalette';
import { MobileBottomNav } from './components/MobileBottomNav';
import { SemesterSetupWizard } from './components/SemesterSetupWizard';
import { FeedbackModal } from './components/FeedbackModal';
import { getGlobalHearts } from './services/heartCounter';
import { CohortTrackModal } from './components/CohortTrackModal';
import { AddCustomCourseModal } from './components/AddCustomCourseModal';
import { EditCourseModal } from './components/EditCourseModal';
import { SwapSubjectModal } from './components/SwapSubjectModal';
import { CreatorFooter } from './components/CreatorFooter';

export const App: React.FC = () => {
  // Clear any residual browser storage so application always starts clean from start on refresh or tab reopen
  useEffect(() => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch (e) {}
  }, []);

  // 1. Course, Batch, Semester & Track State (Neutral initial Sem 1 until user picks Semester 1-8 on entry screen)
  const activeBatches = useMemo(() => getActiveBatches(), []);
  const [hasPickedSemester, setHasPickedSemester] = useState<boolean>(false);
  const [currentSemester, setCurrentSemester] = useState<SemesterId>(1);
  const [batchYear, setBatchYear] = useState<BatchYear>(() => getDefaultBatchForSemester(1));
  const [courses, setCourses] = useState<Course[]>(() =>
    getCoursesForSemester(1, getDefaultBatchForSemester(1), 'general', false)
  );
  const [currentTrackId, setCurrentTrackId] = useState<CohortTrackId>('general');

  // 2. Color Theme (Night Slate Dark default + 1-tap Clean Daylight Light toggle)
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
  }, [theme]);

  // 3. View Mode & Progressive Disclosure States
  const [isDetailedView, setIsDetailedView] = useState<boolean>(false);
  const [showQuickGuide, setShowQuickGuide] = useState<boolean>(false);
  const [showDashboardFilters, setShowDashboardFilters] = useState<boolean>(false);

  // 3. Global Curve Mode & Cutoffs (Defaults to standard 95+ CU curve)
  const [curveMode, setCurveMode] = useState<CurveMode>('standard');
  const [globalCutoffs, setGlobalCutoffs] = useState<GradeCutoffs>(CURVE_PRESETS.standard);

  useEffect(() => {
    if (curveMode !== 'custom') {
      setGlobalCutoffs(CURVE_PRESETS[curveMode]);
    }
  }, [curveMode]);

  // 4. CGPA Forecaster Preferences (Previous CGPA & Credits synced on semester change)
  const [cgpaPrefs, setCgpaPrefs] = useState<{ previousCgpa: number; previousCredits: number }>({
    previousCgpa: 0,
    previousCredits: 0
  });

  // 5. Modal Dialog States
  const [inspectCourseId, setInspectCourseId] = useState<string | null>(null);
  const [isForecasterOpen, setIsForecasterOpen] = useState(false);
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isCutoffModalOpen, setIsCutoffModalOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isTrackModalOpen, setIsTrackModalOpen] = useState(false);
  const [isAddCustomCourseOpen, setIsAddCustomCourseOpen] = useState(false);
  const [isAddSubjectModalOpen, setIsAddSubjectModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [swapTargetCourse, setSwapTargetCourse] = useState<Course | null>(null);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [globalHearts, setGlobalHearts] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('cu_gradepulse_cached_global_hearts') || '0', 10);
    } catch (e) {
      return 0;
    }
  });

  // Fetch real-time global hearts on mount
  useEffect(() => {
    getGlobalHearts().then(count => {
      if (count > 0) setGlobalHearts(count);
    });
  }, []);

  const handleCloseFeedback = useCallback(() => {
    setIsFeedbackOpen(false);
  }, []);

  const handleHeartsUpdated = useCallback((newTotal: number) => {
    setGlobalHearts(prev => Math.max(prev, newTotal));
  }, []);

  // Setup Wizard starts OPEN on Step 0 so students always start from the start!
  const [isSetupWizardOpen, setIsSetupWizardOpen] = useState<boolean>(true);
  const [showFlightPlanBanner, setShowFlightPlanBanner] = useState(false);

  // 6. Filter Tab: All, Core Marks (A), Direct (B), Dual-Mode (C)
  const [filterGroup, setFilterGroup] = useState<'ALL' | 'A' | 'B' | 'C'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'ALL' | 'THEORY' | 'HYBRID' | 'PRACTICAL' | 'DIRECT'>('ALL');
  const [filterCredits, setFilterCredits] = useState<'ALL' | 'HIGH' | 'MID' | 'LOW'>('ALL');

  // 7. Core Calculations
  const calculation: SemesterCalculation = useMemo(() => {
    return calculateSemester(courses, globalCutoffs);
  }, [courses, globalCutoffs]);

  const cgpaForecast = useMemo(() => {
    return calculateCgpaForecast(
      cgpaPrefs.previousCgpa,
      cgpaPrefs.previousCredits,
      calculation.sgpa,
      calculation.totalGradedCredits
    );
  }, [cgpaPrefs, calculation.sgpa, calculation.totalGradedCredits]);

  // Handlers for modifying courses
  const handleUpdateExternal = useCallback((courseId: string, score: number) => {
    setCourses(prev => prev.map(c => {
      if (c.id !== courseId) return c;
      const clamped = Math.max(0, Math.min(score, getExternalInputMax(c)));
      return { ...c, externalTargetScore: clamped, lockedGrade: undefined };
    }));
  }, []);

  const handleUpdateDirectGrade = useCallback((courseId: string, grade: GradeLevel) => {
    setCourses(prev => prev.map(c => {
      if (c.id !== courseId) return c;
      return { ...c, directGrade: grade };
    }));
  }, []);

  const handleLockGrade = useCallback((courseId: string, grade: GradeLevel | undefined) => {
    setCourses(prev => prev.map(c => {
      if (c.id !== courseId) return c;
      return { ...c, lockedGrade: grade };
    }));
  }, []);

  const handleUpdateDirectInternal = useCallback((courseId: string, score: number | undefined) => {
    setCourses(prev => prev.map(c => {
      if (c.id !== courseId) return c;
      const maxInternal = c.components.reduce((sum, component) => sum + component.weightage, 0);
      const clamped = score === undefined ? undefined : Math.max(0, Math.min(score, maxInternal));
      return { ...c, directInternalOverride: clamped, lockedGrade: undefined };
    }));
  }, []);

  const handleUpdateComponentMarks = useCallback((courseId: string, componentId: string, obtained: number) => {
    setCourses(prev => prev.map(c => {
      if (c.id !== courseId || c.manualScoreEntry) return c;
      return {
        ...c,
        directInternalOverride: undefined, // Clear override so individual components are active
        lockedGrade: undefined,
        components: c.components.map(comp => {
          if (comp.id !== componentId) return comp;
          const clamped = Math.max(0, Math.min(obtained, comp.rawMax));
          return { ...comp, rawObtained: clamped };
        })
      };
    }));
  }, []);

  const handleQuickPreset = useCallback((courseId: string, preset: 'full' | 'average' | 'reset') => {
    setCourses(prev => prev.map(c => {
      if (c.id !== courseId) return c;
      if (c.manualScoreEntry) {
        const ratio = preset === 'full' ? 1 : preset === 'average' ? 0.75 : 0;
        const maxInternal = c.components.reduce((sum, component) => sum + component.weightage, 0);
        return {
          ...c,
          directInternalOverride: maxInternal * ratio,
          externalTargetScore: getExternalInputMax(c) * ratio,
          lockedGrade: undefined,
        };
      }
      return {
        ...c,
        directInternalOverride: undefined,
        lockedGrade: undefined,
        components: c.components.map(comp => {
          let score = comp.rawMax;
          if (preset === 'average') score = Math.round(comp.rawMax * 0.75 * 10) / 10;
          if (preset === 'reset') score = 0;
          return { ...comp, rawObtained: score };
        })
      };
    }));
  }, []);

  const handleGlobalQuickPreset = useCallback((preset: 'full' | 'average' | 'reset') => {
    setCourses(prev => prev.map(c => {
      if (c.manualScoreEntry) {
        const ratio = preset === 'full' ? 1 : preset === 'average' ? 0.75 : 0;
        const maxInternal = c.components.reduce((sum, component) => sum + component.weightage, 0);
        return {
          ...c,
          directInternalOverride: maxInternal * ratio,
          lockedGrade: undefined,
          externalTargetScore: getExternalInputMax(c) * ratio,
          directGrade: preset === 'full' ? 'A+' : preset === 'average' ? 'B+' : 'C',
        };
      }
      return {
        ...c,
        directInternalOverride: undefined,
        lockedGrade: undefined,
        components: c.components.map(comp => {
          let score = comp.rawMax;
          if (preset === 'average') score = Math.round(comp.rawMax * 0.75 * 10) / 10;
          if (preset === 'reset') score = 0;
          return { ...comp, rawObtained: score };
        }),
        externalTargetScore: preset === 'full' ? c.externalRawMax : preset === 'average' ? Math.round(c.externalRawMax * 0.75) : 0,
        directGrade: preset === 'full' ? 'A+' : preset === 'average' ? 'B+' : 'C'
      };
    }));
  }, []);

  const handleStartBlank = useCallback(() => {
    setCourses(getCoursesForSemester(currentSemester, batchYear, currentTrackId, false));
  }, [currentSemester, batchYear, currentTrackId]);

  const handleLoadSample = useCallback(() => {
    setCourses(getCoursesForSemester(currentSemester, batchYear, currentTrackId, true));
    try {
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
    } catch (e) {}
  }, [currentSemester, batchYear, currentTrackId]);

  const handleToggleCourseExcluded = useCallback((courseId: string) => {
    setCourses(prev => prev.map(c => {
      if (c.id === courseId) {
        return { ...c, isExcluded: !c.isExcluded };
      }
      return c;
    }));
  }, []);

  const handleIncludeAllCourses = useCallback(() => {
    setCourses(prev => prev.map(c => ({ ...c, isExcluded: false })));
  }, []);

  const handleSaveCustomCutoffs = useCallback((courseId: string, cutoffs: GradeCutoffs | undefined) => {
    setCourses(prev => prev.map(c => {
      if (c.id === courseId) {
        return { ...c, customCutoffs: cutoffs };
      }
      return c;
    }));
  }, []);

  const handleApplyParsedMarks = useCallback((updates: { courseId: string; componentId: string; rawObtained: number }[]) => {
    const lookup = new Map<string, number>();
    for (const u of updates) {
      lookup.set(`${u.courseId}_${u.componentId}`, u.rawObtained);
    }

    setCourses(prev => prev.map(c => {
      if (c.manualScoreEntry) return c;
      return {
        ...c,
        directInternalOverride: undefined,
        components: c.components.map(comp => {
          const key = `${c.id}_${comp.id}`;
          if (lookup.has(key)) {
            return { ...comp, rawObtained: lookup.get(key)! };
          }
          return comp;
        })
      };
    }));
  }, []);

  const handleResetAll = useCallback(() => {
    if (window.confirm('Reset all entered marks to clean blank slate (0)?')) {
      handleStartBlank();
    }
  }, [handleStartBlank]);

  const handleToggleAttendance = useCallback((courseId: string, full: boolean) => {
    setCourses(prev => prev.map(c => {
      if (c.id !== courseId) return c;
      if (c.manualScoreEntry) return c;
      const attComp = c.components.find(comp => comp.category === 'Attendance' || comp.name.toLowerCase().includes('attendance'));
      if (!attComp) return c;
      return {
        ...c,
        directInternalOverride: undefined,
        components: c.components.map(comp => {
          if (comp.id === attComp.id) {
            return { ...comp, rawObtained: full ? comp.rawMax : 0 };
          }
          return comp;
        })
      };
    }));
  }, []);

  const handleClaimAllAttendance = useCallback(() => {
    setCourses(prev => prev.map(c => {
      const hasAtt = c.components.some(comp => comp.category === 'Attendance' || comp.name.toLowerCase().includes('attendance'));
      if (!hasAtt) return c;
      return {
        ...c,
        directInternalOverride: undefined,
        components: c.components.map(comp => {
          if (comp.category === 'Attendance' || comp.name.toLowerCase().includes('attendance')) {
            return { ...comp, rawObtained: comp.rawMax };
          }
          return comp;
        })
      };
    }));
    try {
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
    } catch (e) {}
  }, []);

  const handleSelectTrack = useCallback((newTrackId: CohortTrackId) => {
    setCurrentTrackId(newTrackId);
    setCourses(prev => {
      const switched = switchTrackPreservingMarks(prev, newTrackId);
      return batchYear === '24' ? switched : applyBatchYearToCourses(switched, batchYear);
    });
  }, [batchYear]);

  const handleSelectBatch = useCallback((newBatch: BatchYear) => {
    setBatchYear(newBatch);
    setCourses(prev => applyBatchYearToCourses(prev, newBatch));
  }, []);

  const handleSelectSemester = useCallback((newSem: SemesterId) => {
    const resolvedBatch = getDefaultBatchForSemester(newSem);
    setHasPickedSemester(true);
    setCurrentSemester(newSem);
    setBatchYear(resolvedBatch);
    setFilterGroup('ALL');
    setSearchQuery('');
    setCgpaPrefs(prev => ({
      previousCgpa: newSem === 1 ? 0 : (prev.previousCgpa > 0 ? prev.previousCgpa : 8.25),
      previousCredits: getDefaultPreviousCredits(newSem),
    }));
    const trackForSem = newSem === 5 ? currentTrackId : 'general';
    setCourses(getCoursesForSemester(newSem, resolvedBatch, trackForSem, false));
  }, [currentTrackId]);

  const handleSwapCourse = useCallback((targetCourseId: string, replacement: CatalogSubject) => {
    setCourses(prev => prev.map(c => {
      if (c.id !== targetCourseId) return c;
      return createCourseFromCatalog(replacement, batchYear, undefined, false);
    }));
  }, [batchYear]);

  const handleAddDetectedCourses = useCallback((detectedList: DetectedUnloadedCourse[]) => {
    if (detectedList.length === 0) return;

    setCourses(prev => {
      const existingCodes = new Set(prev.map(c => c.code.toUpperCase()));
      const additions: Course[] = [];

      for (const det of detectedList) {
        if (existingCodes.has(det.formattedCode.toUpperCase())) continue;
        const newCourse = createCourseFromCatalog(det.catalogSubject, batchYear, undefined, false);
        const compScoreMap = new Map(det.parsedComponents.map(p => [p.componentId, p.extractedObtained]));

        newCourse.components = newCourse.components.map(comp => {
          const val = compScoreMap.get(comp.id);
          return val !== undefined ? { ...comp, rawObtained: val } : comp;
        });

        additions.push(newCourse);
        existingCodes.add(newCourse.code.toUpperCase());
      }

      return additions.length > 0 ? [...prev, ...additions] : prev;
    });
  }, [batchYear]);

  const handleAddCatalogCourse = useCallback((subject: CatalogSubject) => {
    const newCourse = createCourseFromCatalog(subject, batchYear, undefined, false);
    setCourses(prev => {
      const exists = prev.some(
        c => c.code.toUpperCase() === newCourse.code.toUpperCase() && c.name.toLowerCase() === newCourse.name.toLowerCase()
      );
      return exists ? prev : [...prev, newCourse];
    });
    if (currentSemester === 5) {
      setCurrentTrackId('custom');
    }
  }, [batchYear, currentSemester]);

  const handleAddCourse = useCallback((newCourse: Course) => {
    setCourses(prev => [...prev, newCourse]);
    if (currentSemester === 5) {
      setCurrentTrackId('custom');
    }
  }, [currentSemester]);

  const handleUpdateCourse = useCallback((updatedCourse: Course) => {
    setCourses(prev => prev.map(c => c.id === updatedCourse.id ? updatedCourse : c));
  }, []);

  const handleDeleteCourse = useCallback((courseId: string) => {
    setCourses(prev => prev.filter(c => c.id !== courseId));
  }, []);

  const handleConvertCourseMode = useCallback((courseId: string, targetType: CourseType) => {
    setCourses(prev => prev.map(c => {
      if (c.id !== courseId) return c;
      return convertCourseMode(c, targetType, currentSemester <= 4);
    }));
  }, [currentSemester]);

  const handleCompleteWizard = useCallback(() => {
    setHasPickedSemester(true);
    setIsSetupWizardOpen(false);
    setShowFlightPlanBanner(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenWizard = useCallback(() => {
    setIsSetupWizardOpen(true);
  }, []);

// Filtered courses for grid
  const displayedCourses = useMemo(() => {
    return courses.filter((c) => {
      // 1. Group filter
      if (filterGroup !== 'ALL' && c.group !== filterGroup) return false;

      // 2. Mode / Scheme filter (handles both Legacy & NEP schemes)
      if (filterMode === 'THEORY' && !['Theory', 'TheoryNEP', 'TheoryMCQ_GR', 'TheoryMCQ_MNG'].includes(c.type)) return false;
      if (filterMode === 'HYBRID' && !['Hybrid', 'HybridNEP'].includes(c.type)) return false;
      if (filterMode === 'PRACTICAL' && !['Practical', 'PracticalNEP', 'ContinuousEvaluation'].includes(c.type)) return false;
      if (filterMode === 'DIRECT' && c.type !== 'DirectGrade') return false;

      // 3. Credits filter
      if (filterCredits === 'HIGH' && c.credits < 4) return false;
      if (filterCredits === 'MID' && (c.credits < 2.5 || c.credits >= 4)) return false;
      if (filterCredits === 'LOW' && c.credits >= 2.5) return false;

      // 4. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q);
      }

      return true;
    });
  }, [courses, filterGroup, filterMode, filterCredits, searchQuery]);

  // Selected course for slide-over inspector
  const inspectedCourse = useMemo(() => {
    return courses.find(c => c.id === inspectCourseId) || null;
  }, [courses, inspectCourseId]);

  const inspectedResult = useMemo(() => {
    return inspectCourseId ? calculation.courses[inspectCourseId] || null : null;
  }, [calculation, inspectCourseId]);

  return (
    <div className="min-h-screen bg-obsidian-900 text-slate-100 flex flex-col relative selection:bg-cyan-500/20 selection:text-cyan-300">
      
      {/* Radial Ambient Mesh Background */}
      <div className="fixed inset-0 pointer-events-none bg-mesh-glow opacity-80" />
      <div className="fixed top-0 left-1/4 w-[600px] h-[600px] bg-indigo-600/5 rounded-full blur-[140px] pointer-events-none" />
      <div className="fixed bottom-0 right-1/4 w-[600px] h-[600px] bg-cyan-600/5 rounded-full blur-[140px] pointer-events-none" />

      {/* Mission Control Top Navigation Bar */}
      <Navbar
        curveMode={curveMode}
        onCurveChange={setCurveMode}
        currentTrackId={currentTrackId}
        batchYear={batchYear}
        currentSemester={currentSemester}
        onSelectBatch={handleSelectBatch}
        onSelectSemester={handleSelectSemester}
        onOpenTrackModal={() => setIsTrackModalOpen(true)}
        onOpenAddCustomCourse={() => setIsAddSubjectModalOpen(true)}
        onOpenForecaster={() => setIsForecasterOpen(true)}
        onOpenPasteModal={() => setIsPasteModalOpen(true)}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onOpenCutoffModal={() => setIsCutoffModalOpen(true)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onOpenWizard={handleOpenWizard}
        onOpenFeedback={() => setIsFeedbackOpen(true)}
        globalHearts={globalHearts}
        theme={theme}
        onToggleTheme={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')}
        onResetAll={handleResetAll}
      />

      {/* Main Content Hub */}
      <main className="flex-1 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6 w-full relative z-10 pb-28 sm:pb-8">
        
        {/* Welcome / Arrival Banner after Completing Setup Flow */}
{showFlightPlanBanner && (
          <div className="mb-3 sm:mb-4">
            {/* MOBILE SLIM BAR (< 640px) */}
            <div className="sm:hidden px-3 py-2 rounded-xl bg-obsidian-850 border border-cyan-500/30 flex items-center justify-between gap-2 shadow-sm">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                <span className="text-xs font-bold text-white truncate">
                  {SEMESTER_METADATA[currentSemester].title} Ready
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setShowQuickGuide(prev => !prev)}
                  className="px-2 py-1 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 text-[11px] font-semibold text-slate-300 border border-white/10 min-h-[30px] flex items-center gap-1 touch-manipulation"
                >
                  <HelpCircle className="w-3 h-3 text-cyan-400" />
                  <span>Guide</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenWizard}
                  className="px-2.5 py-1 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 text-[11px] font-semibold text-cyan-300 border border-cyan-500/30 min-h-[30px] touch-manipulation"
                >
                  Subjects
                </button>
                <button
                  type="button"
                  onClick={() => setShowFlightPlanBanner(false)}
                  aria-label="Dismiss banner"
                  className="p-1 rounded-lg text-slate-400 hover:text-white min-w-[28px] min-h-[28px] flex items-center justify-center touch-manipulation"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* DESKTOP & TABLET BANNER (>= 640px) */}
            <div className="hidden sm:flex p-3.5 rounded-2xl bg-obsidian-850 border border-cyan-500/25 shadow-sm items-center justify-between gap-3 animate-fadeIn">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-cyan-950/60 border border-cyan-500/30 flex items-center justify-center text-cyan-400 flex-shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-white flex items-center gap-2 flex-wrap">
                    <span>{SEMESTER_METADATA[currentSemester].title} Workspace</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-500/30">
                      SGPA: {calculation.sgpa > 0 ? calculation.sgpa.toFixed(2) : '--.--'}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Paste CUIMS marks, slide external targets, or tap any letter grade chip to test SGPA.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setShowQuickGuide(prev => !prev)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors min-h-[34px] flex items-center gap-1.5 ${
                    showQuickGuide
                      ? 'bg-cyan-950 text-cyan-300 border-cyan-500/40'
                      : 'bg-obsidian-900 hover:bg-obsidian-800 text-slate-300 border-white/10'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{showQuickGuide ? 'Hide Guide' : 'How to Use'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenWizard}
                  className="px-3 py-1.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-800 text-xs font-semibold text-cyan-300 border border-white/10 transition-colors min-h-[34px]"
                >
                  Card View
                </button>
                <button
                  type="button"
                  onClick={() => setShowFlightPlanBanner(false)}
                  className="p-1.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-800 text-slate-400 hover:text-white border border-white/10 transition-colors min-h-[34px] min-w-[34px] flex items-center justify-center"
                  title="Dismiss banner"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Interactive 3-Step Plain-Language Guide (On Demand) */}
        {showQuickGuide && (
          <div className="mb-3 sm:mb-4 p-3.5 rounded-2xl glass-card border border-cyan-500/30 space-y-2.5 animate-fadeIn">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-cyan-400" />
                <span>3 Simple Ways to Use CU GradePulse</span>
              </span>
              <button
                type="button"
                onClick={() => setShowQuickGuide(false)}
                className="text-xs font-semibold text-slate-400 hover:text-white px-2 py-0.5 rounded-lg"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-obsidian-900/70 border border-white/10 space-y-1">
                <div className="font-bold text-cyan-300">1. Fill Internal Marks</div>
                <p className="text-[11px] text-slate-400 leading-snug">
                  Type your total internal score directly, or tap <strong>Paste</strong> on any card to copy-paste marks from CUIMS.
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-obsidian-900/70 border border-white/10 space-y-1">
                <div className="font-bold text-emerald-400">2. Check Pass &amp; Next Grade</div>
                <p className="text-[11px] text-slate-400 leading-snug">
                  Slide expected end-term marks to see exact pass floors (<em>Need X/60</em>) and 1-tap next grade jumps.
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-obsidian-900/70 border border-white/10 space-y-1">
                <div className="font-bold text-indigo-400">3. Fast SGPA Guess Mode</div>
                <p className="text-[11px] text-slate-400 leading-snug">
                  In a hurry? Tap <strong>Guess Grade</strong> on any card and pick A+, A, B+ to see your SGPA &amp; CGPA instantly.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Bento Hero Header */}
        <MissionControlHeader
          calc={calculation}
          cgpaForecast={cgpaForecast}
          currentSemester={currentSemester}
          batchYear={batchYear}
          onOpenForecaster={() => setIsForecasterOpen(true)}
        />

        {/* Batch, Semester, Cohort Track Quick Bar & Add Subject */}
        <div className="mb-3 sm:mb-4 p-2 sm:p-3.5 rounded-xl sm:rounded-2xl bg-obsidian-850/60 border border-white/10 flex items-center justify-between gap-2">
          {/* Left Side: Desktop Batch/Sem Switcher + Cohort Pill (Mobile shows Cohort Pill or Credits) */}
          <div className="flex items-center gap-2 min-w-0">
            {/* Batch & Semester Switcher (Desktop/Tablet only — Navbar already handles this on Mobile) */}
            <div className="hidden sm:flex items-center gap-1 bg-obsidian-900/90 border border-white/10 rounded-xl p-1 flex-shrink-0">
              <select
                value={batchYear}
                onChange={(e) => handleSelectBatch(e.target.value)}
                aria-label="Dashboard Batch Year Selector"
                title="Select Admission Batch Year"
                className="px-2 py-1 rounded-lg bg-indigo-950/70 hover:bg-indigo-900/70 text-indigo-300 border border-indigo-500/30 text-[11px] font-mono font-bold focus:outline-none cursor-pointer"
              >
                {activeBatches.map((b) => (
                  <option key={b} value={b} className="bg-obsidian-900 text-slate-100">
                    Batch &apos;{b}
                  </option>
                ))}
              </select>
              <select
                value={currentSemester}
                onChange={(e) => handleSelectSemester(Number(e.target.value) as SemesterId)}
                aria-label="Dashboard Semester Selector"
                className="bg-transparent text-xs font-mono font-bold text-cyan-300 px-1.5 py-1 focus:outline-none cursor-pointer"
              >
                {([1, 2, 3, 4, 5, 6, 7, 8] as SemesterId[]).map((s) => (
                  <option key={s} value={s} className="bg-obsidian-900 text-slate-100">
                    {SEMESTER_METADATA[s].title}
                  </option>
                ))}
              </select>
            </div>

            {currentSemester === 5 ? (
              <button
                type="button"
                onClick={() => setIsTrackModalOpen(true)}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-500/35 text-cyan-300 text-xs font-semibold transition-all min-h-[36px] min-w-0 touch-manipulation"
              >
                <span className="flex-shrink-0">{COHORT_TRACKS_INFO.find(t => t.id === currentTrackId)?.icon || '🌐'}</span>
                <span className="truncate">{COHORT_TRACKS_INFO.find(t => t.id === currentTrackId)?.name || 'General CSE'}</span>
                <span className="text-[10px] text-cyan-400 font-mono flex-shrink-0">▾</span>
              </button>
            ) : (
              <span className="sm:hidden text-xs font-mono font-semibold text-slate-300 pl-1.5 truncate">
                {calculation.totalGradedCredits.toFixed(1)} Graded Cr
              </span>
            )}

            <span className="text-[11px] text-slate-400 hidden lg:inline truncate max-w-sm">
              {currentSemester === 5
                ? COHORT_TRACKS_INFO.find(t => t.id === currentTrackId)?.electiveHighlight
                : SEMESTER_METADATA[currentSemester].subtitle}
            </span>
          </div>

          {/* Right Side: Single Compact Add Subject CTA */}
          <button
            type="button"
            onClick={() => setIsAddSubjectModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold flex items-center gap-1.5 transition-all min-h-[36px] whitespace-nowrap flex-shrink-0 active:scale-95 touch-manipulation shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Subject</span>
          </button>
        </div>

        {/* Section Header & Progressive Filters */}
        <div id="course-matrix" className="space-y-2.5 mb-4 scroll-mt-20">
          {/* Search + Filters Toggle Row */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${courses.length} subjects...`}
                className="w-full pl-8 sm:pl-9 pr-8 py-1.5 sm:py-2 rounded-xl bg-obsidian-850 border border-white/10 text-xs sm:text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60 min-h-[38px] font-sans"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear subject search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                type="button"
                onClick={() => setShowDashboardFilters(prev => !prev)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors touch-manipulation ${
                  showDashboardFilters || filterGroup !== 'ALL' || filterMode !== 'ALL' || filterCredits !== 'ALL'
                    ? 'bg-cyan-950 text-cyan-300 border-cyan-500/40'
                    : 'bg-obsidian-850 text-slate-300 border-white/10 hover:text-white'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Filters</span>
                {(filterGroup !== 'ALL' || filterMode !== 'ALL' || filterCredits !== 'ALL') && (
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                )}
              </button>

              {!showFlightPlanBanner && (
                <button
                  type="button"
                  onClick={() => setShowQuickGuide(prev => !prev)}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1 transition-colors touch-manipulation ${
                    showQuickGuide
                      ? 'bg-cyan-950 text-cyan-300 border-cyan-500/40'
                      : 'bg-obsidian-850 text-slate-300 border-white/10 hover:text-white'
                  }`}
                  title="3-Step Guide"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="hidden sm:inline">Guide</span>
                </button>
              )}

              {(filterGroup !== 'ALL' || filterMode !== 'ALL' || filterCredits !== 'ALL' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterGroup('ALL');
                    setFilterMode('ALL');
                    setFilterCredits('ALL');
                    setSearchQuery('');
                  }}
                  className="min-h-[38px] text-xs font-semibold px-2.5 py-1.5 rounded-xl bg-rose-950/60 border border-rose-500/35 text-rose-300 hover:text-white transition-colors touch-manipulation"
                >
                  Reset
                </button>
              )}

              <span className="hidden sm:inline-flex items-center text-xs font-mono font-semibold px-2.5 py-1.5 rounded-xl bg-obsidian-850 border border-white/10 text-cyan-300 min-h-[38px]">
                {courses.filter(c => !c.isExcluded).reduce((sum, c) => sum + c.credits, 0).toFixed(1)} Cr
              </span>
            </div>
          </div>

          {/* Expandable Filter Chips */}
          {(showDashboardFilters || filterGroup !== 'ALL' || filterMode !== 'ALL' || filterCredits !== 'ALL') && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 animate-fadeIn">
              {([
                { id: 'ALL', label: `All (${courses.length})`, count: courses.length },
                { id: 'A', label: `Core (${courses.filter(c => c.group === 'A').length})`, count: courses.filter(c => c.group === 'A').length },
                { id: 'B', label: `Elective (${courses.filter(c => c.group === 'B').length})`, count: courses.filter(c => c.group === 'B').length },
                { id: 'C', label: `TPP/MNG (${courses.filter(c => c.group === 'C').length})`, count: courses.filter(c => c.group === 'C').length },
              ] as const)
                .filter(tab => tab.id === 'ALL' || tab.count > 0)
                .map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterGroup(tab.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all border min-h-[34px] flex-shrink-0 touch-manipulation ${
                      filterGroup === tab.id
                        ? 'bg-cyan-950 text-cyan-300 border-cyan-500/50'
                        : 'bg-obsidian-850 text-slate-400 border-white/10 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}

              <span className="h-4 w-px bg-white/10 flex-shrink-0 mx-0.5" />

              <select
                value={filterMode}
                onChange={(e) => setFilterMode(e.target.value as typeof filterMode)}
                aria-label="Filter by evaluation scheme"
                className={`px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-mono font-semibold border min-h-[34px] flex-shrink-0 focus:outline-none cursor-pointer touch-manipulation ${
                  filterMode !== 'ALL'
                    ? 'bg-indigo-950 text-indigo-300 border-indigo-500/40'
                    : 'bg-obsidian-850 text-slate-300 border-white/10'
                }`}
              >
                <option value="ALL" className="bg-obsidian-900">Type: All</option>
                <option value="THEORY" className="bg-obsidian-900">Theory</option>
                <option value="HYBRID" className="bg-obsidian-900">Hybrid</option>
                <option value="PRACTICAL" className="bg-obsidian-900">Practical / Lab</option>
                <option value="DIRECT" className="bg-obsidian-900">Direct Grade</option>
              </select>

              <select
                value={filterCredits}
                onChange={(e) => setFilterCredits(e.target.value as typeof filterCredits)}
                aria-label="Filter by course credits"
                className={`px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-mono font-semibold border min-h-[34px] flex-shrink-0 focus:outline-none cursor-pointer touch-manipulation ${
                  filterCredits !== 'ALL'
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-500/40'
                    : 'bg-obsidian-850 text-slate-300 border-white/10'
                }`}
              >
                <option value="ALL" className="bg-obsidian-900">Credits: All</option>
                <option value="HIGH" className="bg-obsidian-900">4–5 Cr (High)</option>
                <option value="MID" className="bg-obsidian-900">3 Cr (Standard)</option>
                <option value="LOW" className="bg-obsidian-900">1–2 Cr (Minor)</option>
              </select>

              {courses.some(c => c.isExcluded) && (
                <button
                  type="button"
                  onClick={handleIncludeAllCourses}
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-cyan-950 text-cyan-300 border border-cyan-500/35 whitespace-nowrap"
                >
                  Include All Excluded
                </button>
              )}
            </div>
          )}
        </div>

        {/* Course Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
          {displayedCourses.map(course => (
            <CourseBentoCard
              key={course.id}
              course={course}
              result={calculation.courses[course.id]}
              totalGradedCredits={calculation.totalGradedCredits}
              isDetailedView={isDetailedView}
              onUpdateExternal={handleUpdateExternal}
              onUpdateDirectGrade={handleUpdateDirectGrade}
              onLockGrade={handleLockGrade}
              onUpdateDirectInternal={handleUpdateDirectInternal}
              onUpdateComponentMarks={handleUpdateComponentMarks}
              onToggleCourseExcluded={handleToggleCourseExcluded}
              onQuickPreset={handleQuickPreset}
              onInspect={(id) => setInspectCourseId(id)}
              onOpenEditCourse={(c) => setEditingCourse(c)}
              onOpenSwapSubject={(c) => setSwapTargetCourse(c)}
              onConvertCourseMode={handleConvertCourseMode}
            />
          ))}

          {displayedCourses.length === 0 && (
            <div className="col-span-full p-8 rounded-2xl glass-card border border-white/10 text-center space-y-3">
              <Search className="w-8 h-8 text-slate-500 mx-auto" />
              <h4 className="text-sm font-bold text-slate-200">No matching subjects</h4>
              <p className="text-xs text-slate-400">
                {searchQuery ? `No subjects match "${searchQuery}"` : 'No subjects in this category.'}
              </p>
              <button
                type="button"
                onClick={() => { 
                    setSearchQuery('');
                    setFilterGroup('ALL');
                    setFilterMode('ALL');
                    setFilterCredits('ALL');
                 }}
                className="px-4 py-2 rounded-xl bg-cyan-950 text-cyan-300 border border-cyan-700/60 text-xs font-semibold transition-all hover:bg-cyan-900"
              >
                Reset Search & Filter
              </button>
            </div>
          )}
        </div>

        {/* Bottom Quick Help & CUIMS Insights Callout */}
        <div className="mt-8 sm:mt-12 p-4 sm:p-6 rounded-2xl glass-card border border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <h4 className="text-xs sm:text-sm font-bold text-slate-100 flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-400 flex-shrink-0" />
              <span>Chandigarh University Weightage & SGPA Formula</span>
            </h4>
              <p className="hidden sm:block text-xs text-slate-400 leading-relaxed max-w-2xl">
              Internal marks scale using <code className="text-cyan-300 font-mono">Weighted_Score = (Raw_Obtained / Raw_Max) * Weightage</code>. In CSE {SEMESTER_METADATA[currentSemester].title}, high-credit courses drive the majority of your SGPA weight. Keep external targets aligned with the live tick-marks on each course slider.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap flex-shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleOpenWizard}
              className="flex-1 sm:flex-none min-h-[38px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 hover:from-cyan-500/30 hover:to-indigo-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold transition-colors text-center"
            >
              Card Deck Flow ⚡
            </button>
            <button
              type="button"
              onClick={() => setIsPasteModalOpen(true)}
              className="flex-1 sm:flex-none min-h-[38px] px-3.5 py-2 rounded-xl bg-obsidian-850 hover:bg-obsidian-800 text-xs font-semibold text-slate-200 border border-white/10 transition-colors text-center"
            >
              Parse CUIMS Text
            </button>
          </div>
        </div>

      </main>

      <CreatorFooter
        globalHearts={globalHearts}
        onOpenFeedback={() => setIsFeedbackOpen(true)}
        variant="dashboard"
      />

      {/* Step-by-Step Card Flow (Rapid Setup Wizard) - Mounted BEFORE modals so all modals naturally layer on top */}
      {isSetupWizardOpen && (
        <SemesterSetupWizard
          isOpen={isSetupWizardOpen}
          onClose={handleCompleteWizard}
          courses={courses}
          results={calculation.courses}
          liveSgpa={calculation.sgpa}
          totalGradedCredits={calculation.totalGradedCredits}
          curveMode={curveMode}
          currentTrackId={currentTrackId}
          batchYear={batchYear}
          currentSemester={currentSemester}
          hasPickedSemester={hasPickedSemester}
          onChangeSemesterPrompt={() => setHasPickedSemester(false)}
          onSelectBatch={handleSelectBatch}
          onSelectSemester={handleSelectSemester}
          onSelectTrack={handleSelectTrack}
          onOpenTrackModal={() => setIsTrackModalOpen(true)}
          onCurveChange={setCurveMode}
          onOpenCutoffModal={() => setIsCutoffModalOpen(true)}
          onUpdateExternal={handleUpdateExternal}
          onUpdateDirectGrade={handleUpdateDirectGrade}
          onLockGrade={handleLockGrade}
          onUpdateDirectInternal={handleUpdateDirectInternal}
          onUpdateComponentMarks={handleUpdateComponentMarks}
          onToggleCourseExcluded={handleToggleCourseExcluded}
          onQuickPreset={handleQuickPreset}
          onToggleAttendance={handleToggleAttendance}
          onClaimAllAttendance={handleClaimAllAttendance}
          onOpenEditCourse={(c) => setEditingCourse(c)}
          onOpenSwapSubject={(c) => setSwapTargetCourse(c)}
          onOpenAddSubject={() => setIsAddSubjectModalOpen(true)}
          onDeleteCourse={handleDeleteCourse}
          onConvertCourseMode={handleConvertCourseMode}
          globalCutoffs={globalCutoffs}
          onSaveCustomCutoffs={handleSaveCustomCutoffs}
          onOpenFeedback={() => setIsFeedbackOpen(true)}
          globalHearts={globalHearts}
          onComplete={handleCompleteWizard}
        />
      )}

      {/* Modals & Slide-over Inspectors */}
      {inspectedCourse && inspectedResult && (
        <CourseDetailModal
          course={inspectedCourse}
          result={inspectedResult}
          globalCutoffs={globalCutoffs}
          onClose={() => setInspectCourseId(null)}
          onUpdateComponentMarks={handleUpdateComponentMarks}
          onUpdateDirectInternal={handleUpdateDirectInternal}
          onUpdateExternal={handleUpdateExternal}
          onUpdateDirectGrade={handleUpdateDirectGrade}
          onQuickPreset={handleQuickPreset}
          onSaveCustomCutoffs={handleSaveCustomCutoffs}
          onOpenEditCourse={(c) => setEditingCourse(c)}
          onConvertCourseMode={handleConvertCourseMode}
        />
      )}

      {isForecasterOpen && (
        <CgpaForecasterModal
          currentSgpa={calculation.sgpa}
          semesterCredits={calculation.totalGradedCredits}
          currentSemester={currentSemester}
          isOpen={isForecasterOpen}
          onClose={() => setIsForecasterOpen(false)}
          previousCgpa={cgpaPrefs.previousCgpa}
          previousCredits={cgpaPrefs.previousCredits}
          onSavePreferences={(cgpa, credits) => setCgpaPrefs({ previousCgpa: cgpa, previousCredits: credits })}
        />
      )}

      {isPasteModalOpen && (
        <CuimsSmartPasteModal
          courses={courses}
          batchYear={batchYear}
          currentSemester={currentSemester}
          isOpen={isPasteModalOpen}
          onClose={() => setIsPasteModalOpen(false)}
          onApplyParsedMarks={handleApplyParsedMarks}
          onAddDetectedCourses={handleAddDetectedCourses}
        />
      )}

      {isExportModalOpen && (
        <ScorecardExportModal
          courses={courses}
          calc={calculation}
          cgpaForecast={cgpaForecast}
          currentSemester={currentSemester}
          batchYear={batchYear}
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
        />
      )}

      {isCutoffModalOpen && (
        <GradeCutoffModal
          isOpen={isCutoffModalOpen}
          onClose={() => setIsCutoffModalOpen(false)}
          curveMode={curveMode}
          onCurveChange={setCurveMode}
          currentCutoffs={globalCutoffs}
          onSaveCutoffs={(cutoffs) => {
            setGlobalCutoffs(cutoffs);
            setCurveMode('custom');
          }}
          courses={courses}
          calc={calculation}
        />
      )}

      {/* Cohort Track Preset Switcher Modal */}
      <CohortTrackModal
        isOpen={isTrackModalOpen}
        onClose={() => setIsTrackModalOpen(false)}
        currentTrackId={currentTrackId}
        onSelectTrack={handleSelectTrack}
        onOpenAddCustomCourse={() => setIsAddCustomCourseOpen(true)}
      />

      {/* Add Custom Course Modal */}
      <AddCustomCourseModal
        isOpen={isAddCustomCourseOpen}
        onClose={() => setIsAddCustomCourseOpen(false)}
        onAddCourse={handleAddCourse}
        currentSemester={currentSemester}
        batchYear={batchYear}
      />

      {/* Edit Course Modal (Name, Code, Credits, Evaluation Mode) */}
      <EditCourseModal
        course={editingCourse}
        currentSemester={currentSemester}
        isOpen={!!editingCourse}
        onClose={() => setEditingCourse(null)}
        onUpdateCourse={handleUpdateCourse}
        onDeleteCourse={handleDeleteCourse}
      />

      {/* Cross-Class Subject Swapper & Catalog Adder Modal */}
      <SwapSubjectModal
        isOpen={!!swapTargetCourse || isAddSubjectModalOpen}
        mode={swapTargetCourse ? 'swap' : 'add'}
        targetCourse={swapTargetCourse}
        existingCourses={courses}
        batchYear={batchYear}
        currentSemester={currentSemester}
        onClose={() => {
          setSwapTargetCourse(null);
          setIsAddSubjectModalOpen(false);
        }}
        onSwapCourse={handleSwapCourse}
        onAddCatalogCourse={handleAddCatalogCourse}
        onOpenAddCustomCourse={() => setIsAddCustomCourseOpen(true)}
      />

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        courses={courses}
        onSelectCourse={(id) => setInspectCourseId(id)}
        onOpenForecaster={() => setIsForecasterOpen(true)}
        onOpenPasteModal={() => setIsPasteModalOpen(true)}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onOpenCutoffModal={() => setIsCutoffModalOpen(true)}
        onOpenWizard={handleOpenWizard}
        onOpenTrackModal={() => setIsTrackModalOpen(true)}
        onOpenAddCustomCourse={() => setIsAddCustomCourseOpen(true)}
        onClaimAllAttendance={handleClaimAllAttendance}
        onCurveChange={setCurveMode}
        onGlobalQuickPreset={handleGlobalQuickPreset}
        onStartBlank={handleStartBlank}
        onLoadSample={handleLoadSample}
        onToggleCourseExcluded={handleToggleCourseExcluded}
        curveMode={curveMode}
        isSimpleMode={!isDetailedView}
        onToggleSimpleMode={() => setIsDetailedView(prev => !prev)}
      />

      {/* Floating Bottom Mission Control Dock for Mobile Phones (displayed on dashboard) */}
      {!isSetupWizardOpen && (
        <MobileBottomNav
          calc={calculation}
          onOpenForecaster={() => setIsForecasterOpen(true)}
          onOpenPasteModal={() => setIsPasteModalOpen(true)}
          onOpenExportModal={() => setIsExportModalOpen(true)}
          onOpenCutoffModal={() => setIsCutoffModalOpen(true)}
          onOpenWizard={handleOpenWizard}
        />
      )}

      {/* Developer Love & Feedback Modal */}
      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={handleCloseFeedback}
        defaultSection={`CU CSE ${SEMESTER_METADATA[currentSemester].title} • Batch '${batchYear}${currentSemester === 5 ? ` (${COHORT_TRACKS_INFO.find(t => t.id === currentTrackId)?.name || 'General CSE'})` : ''}`}
        globalHearts={globalHearts}
        onHeartsUpdated={handleHeartsUpdated}
      />

    </div>
  );
};

export default App;
