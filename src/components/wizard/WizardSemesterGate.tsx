import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { GraduationCap } from 'lucide-react';
import { BatchYear, SemesterId } from '../../types';
import {
  SEMESTER_METADATA,
  getActiveBatches,
  getDefaultBatchForSemester,
} from '../../data/cseCatalog';
import { WIZARD_SLIDE_VARIANTS, getBatchLabel } from './wizardUtils';

interface WizardSemesterGateProps {
  direction: number;
  onSelectSemester?: (sem: SemesterId) => void;
}

export const WizardSemesterGate: React.FC<WizardSemesterGateProps> = ({
  direction,
  onSelectSemester,
}) => {
  const [yearFilterBatch, setYearFilterBatch] = useState<BatchYear | 'all'>('all');

  return (
    <motion.div
      key="step-0-gate"
      custom={direction}
      variants={WIZARD_SLIDE_VARIANTS}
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
              <span className="hidden sm:inline font-normal opacity-80"> ({getBatchLabel(b)})</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-1 sm:mb-2">
        {([1, 2, 3, 4, 5, 6, 7, 8] as SemesterId[])
          .filter((s) => yearFilterBatch === 'all' || getDefaultBatchForSemester(s) === yearFilterBatch)
          .map((s) => {
            const meta = SEMESTER_METADATA[s];
            const autoBatch = getDefaultBatchForSemester(s);
            const yrTag = getBatchLabel(autoBatch);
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
                  <span className="text-emerald-300 font-semibold">{meta.targetCredits} Cr</span>
                  <span className="text-cyan-400 group-hover:translate-x-0.5 transition-transform">
                    {s === 5 ? '9 Tracks →' : 'Open →'}
                  </span>
                </div>
              </button>
            );
          })}
      </div>
    </motion.div>
  );
};
