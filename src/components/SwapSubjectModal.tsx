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
} from '../data/cseCatalog';

interface SwapSubjectModalProps {
  isOpen: boolean;
  targetCourse: Course | null;
  batchYear: BatchYear;
  currentSemester: SemesterId;
  onClose: () => void;
  onSwapCourse: (targetCourseId: string, replacement: CatalogSubject) => void;
  onOpenAddCustomCourse: () => void;
}

const SEMESTER_FILTERS: ('ALL' | SemesterId)[] = ['ALL', 1, 2, 3, 4, 5, 6, 7, 8];

export const SwapSubjectModal: React.FC<SwapSubjectModalProps> = ({
  isOpen,
  targetCourse,
  batchYear,
  currentSemester,
  onClose,
  onSwapCourse,
  onOpenAddCustomCourse,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [semFilter, setSemFilter] = useState<'ALL' | SemesterId>('ALL');

  // Manage native <dialog> showModal / close lifecycle
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && targetCourse) {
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
  }, [isOpen, targetCourse]);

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

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MASTER_CSE_CATALOG.filter((item) => {
      if (semFilter !== 'ALL' && item.defaultSemester !== semFilter) return false;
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
  }, [query, semFilter, batchYear]);

  const handleSelectSubject = (item: CatalogSubject) => {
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

  const getTypeLabel = (type: CatalogSubject['defaultType']) => {
    switch (type) {
      case 'Hybrid':
        return 'HYBRID 70/30';
      case 'ContinuousEvaluation':
        return '100% INTERNAL';
      case 'Practical':
        return 'PRACTICAL 60/40';
      case 'DirectGrade':
        return 'DIRECT GRADE';
      default:
        return 'THEORY 40/60';
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="swap-subject-title"
      className="m-auto w-[calc(100%-1.5rem)] max-w-2xl max-h-[90dvh] rounded-2xl sm:rounded-3xl bg-obsidian-900 border border-white/15 text-slate-100 shadow-[0_0_50px_rgba(0,0,0,0.85)] p-0 overflow-hidden backdrop:bg-obsidian-950/85 backdrop:backdrop-blur-md open:flex open:flex-col"
    >
      {/* Modal Header */}
      <div className="flex items-start justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10 bg-obsidian-850/95 flex-shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.25)] flex-shrink-0">
            <ArrowLeftRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <h1 id="swap-subject-title" className="text-sm sm:text-lg font-bold text-white flex items-center gap-2 flex-wrap">
              <span>Swap Cross-Class Subject</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800/60">
                Batch &apos;{batchYear}
              </span>
            </h1>
            {targetCourse && (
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
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {SEMESTER_FILTERS.map((sf) => {
            const active = semFilter === sf;
            const label = sf === 'ALL' ? `All (${MASTER_CSE_CATALOG.length})` : `Sem ${sf}`;
            return (
              <button
                key={String(sf)}
                type="button"
                onClick={() => setSemFilter(sf)}
                className={`min-h-[36px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-full text-[11px] font-mono font-semibold whitespace-nowrap border transition-all flex-shrink-0 touch-manipulation ${
                  active
                    ? 'bg-cyan-950 text-cyan-300 border-cyan-500/60 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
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
      <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-2 overscroll-contain">
        {filteredCatalog.length > 0 ? (
          filteredCatalog.map((item) => {
            const formattedCode = formatCourseCode(item.baseCode, batchYear);
            const isSameCurrent =
              targetCourse &&
              targetCourse.code.toUpperCase() === formattedCode.toUpperCase() &&
              targetCourse.name.toLowerCase() === item.name.toLowerCase();

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSubject(item)}
                className={`w-full min-h-[56px] p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2.5 touch-manipulation active:scale-[0.99] ${
                  isSameCurrent
                    ? 'bg-cyan-950/35 border-cyan-500/50'
                    : 'bg-obsidian-850/70 hover:bg-obsidian-800 border-white/10 hover:border-cyan-500/40'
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
                      {getTypeLabel(item.defaultType)}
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

                  <p className="text-xs sm:text-sm font-semibold text-slate-100 leading-snug break-words">
                    {item.name}
                  </p>
                </div>

                <div className="flex-shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[11px] font-bold font-mono">
                  {isSameCurrent ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Active</span>
                    </>
                  ) : (
                    <>
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      <span className="hidden xs:inline">Swap</span>
                    </>
                  )}
                </div>
              </button>
            );
          })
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
      <div className="px-4 sm:px-6 py-3 border-t border-white/10 bg-obsidian-850/95 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 flex-shrink-0">
        <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
          <span>Swapping replaces the slot with exact CU credits &amp; assessment components.</span>
        </span>

        <button
          type="button"
          onClick={handleOpenCustom}
          className="min-h-[44px] sm:min-h-[36px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-900/60 to-violet-900/60 hover:from-indigo-800/70 hover:to-violet-800/70 text-indigo-200 border border-indigo-500/40 text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap touch-manipulation"
        >
          <Plus className="w-3.5 h-3.5 text-cyan-400" />
          <span>Can&apos;t find it? + Add Custom Subject</span>
        </button>
      </div>
    </dialog>
  );
};
