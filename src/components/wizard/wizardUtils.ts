import { BatchYear, Course, CourseResult } from '../../types';

export const BATCH_YEAR_LABELS: Record<string, string> = {
  '26': '1st Yr',
  '25': '2nd Yr',
  '24': '3rd Yr',
  '23': '4th Yr',
};

export const WIZARD_SLIDE_VARIANTS = {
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
    },
  },
  exit: (dir: number) => ({
    x: dir < 0 ? 48 : -48,
    opacity: 0,
    transition: {
      duration: 0.14,
      ease: 'easeIn',
    },
  }),
};

export function isCourseEntered(course: Course, res?: CourseResult): boolean {
  if (course.type === 'DirectGrade') {
    return !!course.directGrade;
  }
  return !!course.lockedGrade || (!!res && (res.weightedInternalScore > 0 || res.weightedExternalScore > 0));
}

export function getCourseSchemeMeta(course: Course, maxInternalWeightage: number): {
  tag: string;
  pillStyle: string;
} {
  if (course.type === 'Hybrid') {
    return {
      tag: `HYB ${Math.round(maxInternalWeightage)}/${Math.round(course.externalWeightage)}`,
      pillStyle: 'bg-purple-950/60 text-purple-300 border-purple-500/30',
    };
  }
  if (course.type === 'ContinuousEvaluation') {
    return {
      tag: '100% INT',
      pillStyle: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30',
    };
  }
  if (course.type === 'Practical') {
    return {
      tag: `PRAC ${Math.round(maxInternalWeightage)}/${Math.round(course.externalWeightage)}`,
      pillStyle: 'bg-amber-950/60 text-amber-300 border-amber-500/30',
    };
  }
  if (course.type === 'DirectGrade') {
    return {
      tag: 'DIRECT',
      pillStyle: 'bg-indigo-950/60 text-indigo-300 border-indigo-500/30',
    };
  }
  return {
    tag: `TH ${Math.round(maxInternalWeightage)}/${Math.round(course.externalWeightage)}`,
    pillStyle: 'bg-cyan-950/60 text-cyan-300 border-cyan-500/30',
  };
}

export function getBatchLabel(batchYear: BatchYear): string {
  return BATCH_YEAR_LABELS[batchYear] || 'CSE';
}
