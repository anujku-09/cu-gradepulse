export type SemesterId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type BatchYear = string;

export type CourseType = 'Practical' | 'Theory' | 'Hybrid' | 'ContinuousEvaluation' | 'DirectGrade';

export type AssessmentComponent = {
  id: string;
  name: string;
  rawMax: number;
  weightage: number;
  rawObtained: number;
  category?: 'Experiment' | 'MST' | 'Assignment' | 'Quiz' | 'Attendance' | 'Surprise Test' | 'Viva' | 'Theory' | 'PracticalEvaluation' | 'Other';
};

export type GradeLevel = 'A+' | 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D' | 'F';

export interface GradeCutoffs {
  'A+': number;
  'A': number;
  'B+': number;
  'B': number;
  'C+': number;
  'C': number;
  'D': number;
  'F': number;
}

export type CurveMode = 'standard' | 'lenient' | 'strict' | 'custom';

export type CohortTrackId = 'general' | 'apple' | 'aiml' | 'iot' | 'industry' | 'cloud' | 'cyber' | 'dual-nptel' | 'custom';

export interface CohortTrackInfo {
  id: CohortTrackId;
  name: string;
  badge: string;
  icon: string;
  shortDesc: string;
  description: string;
  electiveHighlight: string;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  credits: number;
  type: CourseType;
  group: 'A' | 'B' | 'C';
  // External assessment details
  externalName: string;
  externalRawMax: number;
  externalWeightage: number;
  externalTargetScore: number;
  // Internal assessment components
  components: AssessmentComponent[];
  // Optional direct internal override (if user wants to type total internal directly)
  directInternalOverride?: number;
  manualScoreEntry?: boolean; // Internal and external scores are entered as weighted totals
  // Group B Direct Grade
  directGrade?: GradeLevel;
  lockedGrade?: GradeLevel; // Quick gut-feeling grade override preserving marks underneath
  isExcluded?: boolean; // When true, this subject is disallowed/excluded from contributing to SGPA & credits
  customCutoffs?: GradeCutoffs;
  isCustom?: boolean; // When true, custom added subject
}

export interface CourseResult {
  courseId: string;
  code: string;
  name: string;
  credits: number;
  weightedInternalScore: number;
  maxInternalWeightage: number;
  weightedExternalScore: number;
  maxExternalWeightage: number;
  totalWeightedScore: number;
  predictedGrade: GradeLevel;
  gradePoint: number;
  isBacklog: boolean; // F grade
  isExcluded: boolean; // When true, excluded from SGPA calculations
  effectiveCredits: number;
  gradeCutoffs: GradeCutoffs;
  targetRequirements: {
    grade: GradeLevel;
    requiredExternalRaw: number;
    possible: boolean;
    alreadyAchieved: boolean;
  }[];
}

export interface SemesterCalculation {
  courses: Record<string, CourseResult>;
  totalGradedCredits: number;
  totalEarnedGradePoints: number;
  sgpa: number;
  hasBacklog: boolean;
  backlogCourses: string[];
  totalInternalEarned: number;
  totalInternalMax: number;
  overallInternalPercentage: number;
}

export interface CgpaForecast {
  previousCgpa: number;
  previousCredits: number;
  semesterSgpa: number;
  semesterCredits: number;
  predictedCgpa: number;
  cgpaDelta: number;
}
