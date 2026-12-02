import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  X,
  Search,
  ArrowLeftRight,
  Plus,
  BookOpen,
  Sparkles,
  Check,
} from 'lucide-react';
import { BatchYear, Course, SemesterId } from '../types';
import {
  CatalogSubject,
  MASTER_CSE_CATALOG,
  SEMESTER_METADATA,
  formatCourseCode,
  toYearAgnosticKey,
} from '../data/cseCatalog';

interface SwapSubjectModalProps {
  isOpen: boolean;
  mode?: 'swap' | 'add';
  targetCourse: Course | null;
  existingCourses?: Course[];
  batchYear: BatchYear;
  currentSemester: SemesterId;
  onClose: () => void;
  onSwapCourse: (targetCourseId: string, replacement: CatalogSubject) => void;
  onAddCatalogCourse?: (subject: CatalogSubject) => void;
  onOpenAddCustomCourse: () => void;
}

const SEMESTER_FILTERS: ('ALL' | 'ADJACENT' | SemesterId)[] = ['ALL', 'ADJACENT', 1, 2, 3, 4, 5, 6, 7, 8];

function getAdjacentSemesters(sem: SemesterId): SemesterId[] {
  switch (sem) {
    case 1: return [2];
    case 2: return [1, 3];
    case 3: return [4, 2];
    case 4: return [3, 5];
    case 5: return [6, 4];
    case 6: return [5, 7];
    case 7: return [8, 6];
    case 8: return [7];
  }
}

export const SwapSubjectModal: React.FC<SwapSubjectModalProps> = ({
  isOpen,
  mode = 'swap',
  targetCourse,
  existingCourses = [],
  batchYear,
  currentSemester,
  onClose,
  onSwapCourse,
  onAddCatalogCourse,
  onOpenAddCustomCourse,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [semFilter, setSemFilter] = useState<'ALL' | 'ADJACENT' | SemesterId>('ALL');

  const isAddMode = mode === 'add' || !targetCourse;
  const adjacentSems = useMemo(() => getAdjacentSemesters(currentSemester), [currentSemester]);

  // Manage native <dialog> showModal / close lifecycle
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && (targetCourse || mode === 'add')) {
      setQuery('');
      setSemFilter('ALL');
      if (!dialog.open) {
        dialog.showModal();
        // Focus search input after top-layer promotion
        requestAnimationFrame(() => {
          searchInputRef.current?.focus();
        });
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, targetCourse, mode]);

  // Sync React state when user dismisses dialog via Esc, mobile back gesture, or light-dismiss
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      if (isOpen) {
        onClose();
      }
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [isOpen, onClose]);

  // Progressive fallback for browsers without native `closedby="any"` (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const existingCodeKeys = useMemo(() => {
    return new Set(existingCourses.map((c) => toYearAgnosticKey(c.code)));
  }, [existingCourses]);

  const isAlreadyAdded = (item: CatalogSubject) => {
    const key = toYearAgnosticKey(item.baseCode);
    if (existingCodeKeys.has(key)) return true;
    return existingCourses.some((c) => c.name.toLowerCase() === item.name.toLowerCase());
  };

  const suggestedAdjacent = useMemo(() => {
    return MASTER_CSE_CATALOG
      .filter((item) => adjacentSems.includes(item.defaultSemester) && !isAlreadyAdded(item))
      .sort((a, b) => adjacentSems.indexOf(a.defaultSemester) - adjacentSems.indexOf(b.defaultSemester));
  }, [adjacentSems, existingCodeKeys, existingCourses]);

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MASTER_CSE_CATALOG.filter((item) => {
      if (semFilter === 'ADJACENT' && !adjacentSems.includes(item.defaultSemester)) return false;
      if (semFilter !== 'ALL' && semFilter !== 'ADJACENT' && item.defaultSemester !== semFilter) return false;
      if (!q) return true;

      const formatted = formatCourseCode(item.baseCode, batchYear).toLowerCase();
      const base = item.baseCode.toLowerCase();
      const name = item.name.toLowerCase();
      const semText = `sem ${item.defaultSemester} semester ${item.defaultSemester}`;
      const tagsMatch = item.tags?.some((t) => t.toLowerCase().includes(q));
      const noteMatch = item.batchNote?.toLowerCase().includes(q);

      return (
        formatted.includes(q) ||
        base.includes(q) ||
        name.includes(q) ||
        semText.includes(q) ||
        !!tagsMatch ||
        !!noteMatch
      );
    });
  }, [query, semFilter, batchYear, adjacentSems]);

  const handleSelectSubject = (item: CatalogSubject) => {
    if (isAddMode) {
      if (isAlreadyAdded(item)) return;
      onAddCatalogCourse?.(item);
      dialogRef.current?.close();
      return;
    }
    if (!targetCourse) return;
    onSwapCourse(targetCourse.id, item);
    dialogRef.current?.close();
  };

  const handleOpenCustom = () => {
    dialogRef.current?.close();
    onOpenAddCustomCourse();
  };

  const getTypeBadgeStyle = (type: CatalogSubject['defaultType']) => {
    switch (type) {
      case 'Hybrid':
        return 'bg-purple-950/60 text-purple-300 border-purple-500/30';
      case 'ContinuousEvaluation':
        return 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30';
      case 'Practical':
        return 'bg-amber-950/60 text-amber-300 border-amber-500/30';
      case 'DirectGrade':
        return 'bg-indigo-950/60 text-indigo-300 border-indigo-500/30';
      default:
        return 'bg-cyan-950/60 text-cyan-300 border-cyan-500/30';
    }
  };

  const getTypeLabel = (item: CatalogSubject) => {
    const isNep = item.defaultSemester <= 4;
    switch (item.defaultType) {
      case 'Hybrid':
        return isNep ? 'HYBRID 75/25' : 'HYBRID 70/30';
      case 'ContinuousEvaluation':
        return '100% INTERNAL';
      case 'Practical':
        return 'PRACTICAL 60/40';
      case 'DirectGrade':
        return 'DIRECT GRADE';
      default:
        return isNep && !item.baseCode.toUpperCase().startsWith('UCT-') ? 'THEORY 50/50' : 'THEORY 40/60';
    }
  };

  const renderSubjectOption = (item: CatalogSubject, keyPrefix: string) => {
    const formattedCode = formatCourseCode(item.baseCode, batchYear);
    const isSameCurrent =
      !isAddMode &&
      targetCourse &&
      targetCourse.code.toUpperCase() === formattedCode.toUpperCase() &&
      targetCourse.name.toLowerCase() === item.name.toLowerCase();
    const alreadyAdded = isAddMode && isAlreadyAdded(item);

    return (
      <button
        key={`${keyPrefix}-${item.id}`}
        type="button"
        disabled={alreadyAdded}
        onClick={() => handleSelectSubject(item)}
        className={`w-full h-full min-h-[60px] px-3.5 py-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2.5 touch-manipulation ${
          alreadyAdded
            ? 'bg-emerald-950/20 border-emerald-500/25 opacity-70 cursor-default'
            : isSameCurrent
            ? 'bg-cyan-950/35 border-cyan-500/50 active:scale-[0.99]'
            : 'bg-obsidian-850/70 hover:bg-obsidian-800 border-white/10 hover:border-cyan-500/40 active:scale-[0.99]'
        }`}
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-mono text-xs font-bold text-white px-2 py-0.5 rounded bg-white/[0.07] border border-white/10">
              {formattedCode}
            </span>
            <span className="font-mono text-[11px] font-bold text-cyan-300 px-1.5 py-0.5 rounded bg-cyan-950/50 border border-cyan-800/40">
              {item.credits.toFixed(1)} Cr
            </span>
            <span className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border ${getTypeBadgeStyle(item.defaultType)}`}>
              {getTypeLabel(item)}
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              Sem {SEMESTER_METADATA[item.defaultSemester].roman}
            </span>
            {item.batchNote && (
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-indigo-950/70 text-indigo-300 border border-indigo-500/30">
                {item.batchNote}
              </span>
            )}
          </div>

          <p className="text-xs sm:text-[13px] font-semibold text-slate-100 leading-snug break-words">
            {item.name}
          </p>
        </div>

        <div className={`flex-shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold font-mono whitespace-nowrap ${
          alreadyAdded
            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
            : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
        }`}>
          {alreadyAdded ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>Added</span>
            </>
          ) : isSameCurrent ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>Active</span>
            </>
          ) : isAddMode ? (
            <>
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </>
          ) : (
            <>
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Swap</span>
            </>
          )}
        </div>
      </button>
    );
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="swap-subject-title"
      className="fixed inset-0 m-auto w-[calc(100%-1.25rem)] sm:w-[min(92vw,52rem)] max-w-[52rem] h-[min(86dvh,740px)] max-h-[88dvh] rounded-2xl sm:rounded-3xl bg-obsidian-900 border border-white/15 text-slate-100 shadow-[0_0_60px_rgba(0,0,0,0.85)] p-0 overflow-hidden backdrop:bg-obsidian-950/85 backdrop:backdrop-blur-md open:flex open:flex-col"
    >
      {/* Modal Header */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10 bg-obsidian-850/95 flex-shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.25)] flex-shrink-0">
            {isAddMode ? <Plus className="w-4 h-4 sm:w-5 sm:h-5" /> : <ArrowLeftRight className="w-4 h-4 sm:w-5 sm:h-5" />}
          </div>
          <div className="min-w-0">
            <h1 id="swap-subject-title" className="text-sm sm:text-lg font-bold text-white flex items-center gap-2 flex-wrap">
              <span>{isAddMode ? `Add Subject to Sem ${currentSemester}` : 'Swap Cross-Class Subject'}</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800/60">
                Batch &apos;{batchYear}
              </span>
            </h1>
            {isAddMode ? (
              <p className="text-[11px] sm:text-xs text-slate-400 truncate mt-0.5">
                Quick-pick from adjacent semesters ({adjacentSems.map(s => `Sem ${s}`).join(' / ')}) or search all BE CSE subjects.
              </p>
            ) : targetCourse && (
              <p className="text-[11px] sm:text-xs text-slate-400 truncate mt-0.5">
                Replacing <span className="font-mono text-cyan-300 font-semibold">{targetCourse.code}</span> • {targetCourse.name}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close swap subject dialog"
          className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors flex-shrink-0 touch-manipulation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Search & Semester Filters */}
      <div className="px-4 sm:px-6 pt-3.5 pb-2.5 border-b border-white/10 bg-obsidian-900/95 space-y-2.5 flex-shrink-0">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any CSE subject by code, name, or topic (e.g. CST-205, OS, CN, DAA)..."
            aria-label="Search BE CSE subject catalog"
            className="w-full min-h-[44px] pl-9 pr-9 py-2 rounded-xl bg-obsidian-850 border border-white/10 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 font-sans"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search query"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-white rounded-lg"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Semester Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto sm:overflow-visible sm:flex-wrap no-scrollbar pb-0.5">
          {SEMESTER_FILTERS.map((sf) => {
            const active = semFilter === sf;
            const label =
              sf === 'ALL'
                ? `All (${MASTER_CSE_CATALOG.length})`
                : sf === 'ADJACENT'
                ? `Adjacent (${adjacentSems.map(s => `S${s}`).join('/')})`
                : `Sem ${sf}`;
            return (
              <button
                key={String(sf)}
                type="button"
                onClick={() => setSemFilter(sf)}
                className={`min-h-[34px] sm:min-h-[28px] px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold whitespace-nowrap border transition-all flex-shrink-0 touch-manipulation ${
                  active
                    ? 'bg-cyan-950 text-cyan-300 border-cyan-500/60 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                    : sf === 'ADJACENT'
                    ? 'bg-amber-950/40 text-amber-300 border-amber-500/35 hover:text-white'
                    : sf === currentSemester
                    ? 'bg-indigo-950/40 text-indigo-300 border-indigo-500/30 hover:text-white'
                    : 'bg-obsidian-850 text-slate-400 border-white/10 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Catalog Results List */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:px-6 sm:py-4 space-y-3 overscroll-contain">
        {/* Pinned Adjacent Semester Suggestions when viewing All without active search */}
        {semFilter === 'ALL' && !query.trim() && suggestedAdjacent.length > 0 && (
          <div className="space-y-2 pb-3 border-b border-white/10">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Suggested from Adjacent {adjacentSems.length === 1 ? `Sem ${adjacentSems[0]}` : `Sems ${adjacentSems.join(' & ')}`}</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {suggestedAdjacent.length} available
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {suggestedAdjacent.map((item) => renderSubjectOption(item, 'adj'))}
            </div>
          </div>
        )}

        {filteredCatalog.length > 0 ? (
          <div className="space-y-2">
            {semFilter === 'ALL' && !query.trim() && suggestedAdjacent.length > 0 && (
              <div className="px-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                All BE CSE Subjects (Sem 1–8)
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {filteredCatalog.map((item) => renderSubjectOption(item, 'cat'))}
            </div>
          </div>
        ) : (
          <div className="py-10 px-4 text-center space-y-2.5">
            <BookOpen className="w-8 h-8 text-slate-500 mx-auto" />
            <p className="text-sm font-bold text-slate-200">No catalog subject matched &ldquo;{query}&rdquo;</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              You can create any custom subject with custom credits and evaluation scheme in seconds.
            </p>
          </div>
        )}
      </div>

      {/* Footer Shortcut */}
      <div className="px-4 sm:px-6 py-3 border-t border-white/10 bg-obsidian-850/95 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 flex-shrink-0">
        <span className="text-[11px] text-slate-400 flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
          <span className="leading-snug">
            {isAddMode
              ? 'Adding loads exact CU credits & assessment components for this semester.'
              : 'Swapping replaces the slot with exact CU credits & assessment components.'}
          </span>
        </span>

        <button
          type="button"
          onClick={handleOpenCustom}
          className="min-h-[42px] sm:min-h-[36px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-900/60 to-violet-900/60 hover:from-indigo-800/70 hover:to-violet-800/70 text-indigo-200 border border-indigo-500/40 text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap flex-shrink-0 touch-manipulation"
        >
          <Plus className="w-3.5 h-3.5 text-cyan-400" />
          <span>Can&apos;t find it? Add Custom Subject</span>
        </button>
      </div>
    </dialog>
  );
};
