import { BatchYear, CohortTrackId, Course, CourseType, SemesterId } from '../types';
import {
  INITIAL_BLANK_COURSES,
  SAMPLE_CSE_COURSES,
  createContinuousInternalComponents,
  createNepHybridComponents,
  createNepPracticalComponents,
  createNepTheoryComponents,
  createPathwayMcqComponents,
  createSoftSkillsComponents,
  createStandardHybridComponents,
  createStandardPracticalComponents,
  createStandardTheoryComponents,
  createUctMcqComponents,
  getCoursesForTrack,
} from './courses';

export interface CatalogSubject {
  id: string;
  baseCode: string;
  name: string;
  credits: number;
  defaultType: CourseType;
  group: 'A' | 'B' | 'C';
  defaultSemester: SemesterId;
  isExcluded?: boolean;
  batchNote?: string;
  tags?: string[];
}

export interface SemesterMetaInfo {
  id: SemesterId;
  roman: string;
  title: string;
  subtitle: string;
  targetCredits: number;
}

export const SEMESTER_METADATA: Record<SemesterId, SemesterMetaInfo> = {
  1: { id: 1, roman: 'I', title: 'Semester I', subtitle: 'Foundations & Physics', targetCredits: 21 },
  2: { id: 2, roman: 'II', title: 'Semester II', subtitle: 'Data Structures & Digital Logic', targetCredits: 23 },
  3: { id: 3, roman: 'III', title: 'Semester III', subtitle: 'OOP, Architecture, DBMS & P&S', targetCredits: 25 },
  4: { id: 4, roman: 'IV', title: 'Semester IV', subtitle: 'OS, Python, DAA & SE', targetCredits: 26 },
  5: { id: 5, roman: 'V', title: 'Semester V', subtitle: 'Core CSE & Specialization Tracks', targetCredits: 23 },
  6: { id: 6, roman: 'VI', title: 'Semester VI', subtitle: 'System Design, TOC & Capstone-I', targetCredits: 25 },
  7: { id: 7, roman: 'VII', title: 'Semester VII', subtitle: 'PDC, Summer Training & Capstone-II', targetCredits: 17 },
  8: { id: 8, roman: 'VIII', title: 'Semester VIII', subtitle: 'Capstone-III / Industrial Internship', targetCredits: 12 },
};

/**
 * Default cumulative completed credits prior to the given semester.
 * Preserves 76 credits for Semester 5 (Batch '24) while using curriculum totals for all others.
 */
export function getDefaultPreviousCredits(semester: SemesterId): number {
  switch (semester) {
    case 1: return 0;
    case 2: return 21;
    case 3: return 44;
    case 4: return 69;
    case 5: return 76;
    case 6: return 99;
    case 7: return 124;
    case 8: return 141;
  }
}

/**
 * Academic Session Year & Automatic Batch Resolution
 * Academic session runs July (month >= 6) through June of the following year:
 * - Sem 1 & 2 -> Academic Start Year (e.g., Batch '26 in 2026-27, '27 in 2027-28)
 * - Sem 3 & 4 -> Start Year - 1      (e.g., Batch '25 in 2026-27, '26 in 2027-28)
 * - Sem 5 & 6 -> Start Year - 2      (e.g., Batch '24 in 2026-27, '25 in 2027-28)
 * - Sem 7 & 8 -> Start Year - 3      (e.g., Batch '23 in 2026-27, '24 in 2027-28)
 */
export function getAcademicStartYear(date: Date = new Date()): number {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0 = Jan, 6 = Jul
  return month >= 6 ? year : year - 1;
}

export function getDefaultBatchForSemester(semester: SemesterId, date: Date = new Date()): BatchYear {
  const academicStartYear = getAcademicStartYear(date);
  const yearOffset = Math.floor((semester - 1) / 2);
  const admissionYear = academicStartYear - yearOffset;
  return String(admissionYear % 100).padStart(2, '0');
}

export function getActiveBatches(date: Date = new Date()): BatchYear[] {
  const academicStartYear = getAcademicStartYear(date);
  return [0, 1, 2, 3].map((offset) => String((academicStartYear - offset) % 100).padStart(2, '0'));
}

/**
 * Strip leading 2-digit batch year prefix (e.g. '23', '24', '25', '26', '27') from standard CU codes.
 */
export function stripBatchPrefix(code: string): string {
  return code.trim().toUpperCase().replace(/^\d{2}(?=[A-Z]{2,3}[-_]?)/, '');
}

/**
 * Year-agnostic normalized lookup key (e.g. '24CSH-301', '26CSH-301', 'CSH-301' -> 'csh301').
 */
export function toYearAgnosticKey(code: string): string {
  return stripBatchPrefix(code).toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Format a year-agnostic base code with the selected BatchYear (e.g. '23', '24', '25', '26', '27').
 * Generic elective/slot identifiers like PE-2, PE-3, OE-1, GP-2 stay unprefixed.
 */
export function formatCourseCode(baseCode: string, batchYear: BatchYear): string {
  const clean = stripBatchPrefix(baseCode);
  if (/^(PE|OE|GP)[-_]/i.test(clean)) {
    return clean;
  }
  if (/^[A-Z]{3}[-_]/i.test(clean)) {
    return `${batchYear}${clean}`;
  }
  return clean;
}

/**
 * Complete BE CSE Curriculum Pool across Semesters 1–8 + Batch '24 / '25 Variants
 */
export const MASTER_CSE_CATALOG: CatalogSubject[] = [
  // ========================
  // SEMESTER 1 (20 Cr)
  // ========================
  { id: 'sem1-csh107', baseCode: 'CSH-101', name: 'Logical Thinking & Problem Solving', credits: 4.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 1, tags: ['c', 'programming', 'logic', 'csh-107', '107'] },
  { id: 'sem1-smt121', baseCode: 'SMT-121', name: 'Mathematics-I', credits: 5.0, defaultType: 'Theory', group: 'A', defaultSemester: 1, tags: ['maths', 'calculus'] },
  { id: 'sem1-pch110', baseCode: 'PCH-110', name: 'Communication Skills-I', credits: 1.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 1, tags: ['english', 'communication'] },
  { id: 'sem1-cst110', baseCode: 'CST-110', name: 'Academic and Career Pathway Planning', credits: 1.0, defaultType: 'DirectGrade', group: 'C', defaultSemester: 1, tags: ['pathway', 'career'] },
  { id: 'sem1-sph143', baseCode: 'SPH-143', name: 'Semiconductor Physics & Applications', credits: 3.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 1, tags: ['physics', 'semiconductor'] },
  { id: 'sem1-uct103', baseCode: 'UCT-103', name: 'Universal Human Values, Ethics and Life Skills-1', credits: 1.0, defaultType: 'Theory', group: 'A', defaultSemester: 1, tags: ['uhv', 'values'] },
  { id: 'sem1-ecp103', baseCode: 'ECP-103', name: 'Emerging & Disruptive Technologies Workshop', credits: 2.0, defaultType: 'Practical', group: 'A', defaultSemester: 1, tags: ['workshop', 'iot', 'tech'] },
  { id: 'sem1-sph141', baseCode: 'SPH-141', name: 'Engineering Physics', credits: 4.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 1, tags: ['physics'] },
  { id: 'sem2-ecp102', baseCode: 'ECP-102', name: 'AI Applications Lab', credits: 1.0, defaultType: 'Practical', group: 'A', defaultSemester: 1, tags: ['ai', 'lab'] },
  {
    id: 'sem1-mep101',
    baseCode: 'MEP-101',
    name: 'Workshop',
    credits: 1.0,
    defaultType: 'Practical',
    group: 'A',
    defaultSemester: 1,
    tags: ['workshop', 'mechanical', 'mep', 'lab'],
  },

  // ========================
  // SEMESTER 2 (23 Cr)
  // ========================
  { id: 'sem2-csh103', baseCode: 'CSH-103', name: 'Basic Data Structures', credits: 4.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 2, tags: ['dsa', 'c++', 'arrays'] },
  { id: 'sem2-smt125', baseCode: 'SMT-125', name: 'Mathematics-II', credits: 5.0, defaultType: 'Theory', group: 'A', defaultSemester: 2, tags: ['maths', 'linear algebra'] },
  { id: 'sem2-pch111', baseCode: 'PCH-111', name: 'Communications Skills-II', credits: 1.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 2, tags: ['english', 'communication'] },
  { id: 'sem2-gpt121', baseCode: 'GPT-121', name: 'General Proficiency-I', credits: 1.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 2, tags: ['gp', 'proficiency'] },
  { id: 'sem2-csp105', baseCode: 'CSP-105', name: 'Programming Practice', credits: 1.0, defaultType: 'Practical', group: 'A', defaultSemester: 2, tags: ['coding', 'practice'] },
  { id: 'sem2-ech101', baseCode: 'ECH-101', name: 'Digital Electronics', credits: 4.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 2, tags: ['de', 'gates', 'logic'] },
  { id: 'sem2-tdt152', baseCode: 'TDT-152', name: 'Aptitude-I', credits: 1.0, defaultType: 'Theory', group: 'C', defaultSemester: 2, tags: ['aptitude', 'tpp', 'mng'] },
  { id: 'sem2-csp102', baseCode: 'CSP-102', name: 'Design Thinking & Innovation', credits: 1.0, defaultType: 'Practical', group: 'A', defaultSemester: 2, tags: ['dti', 'innovation'] },
  { id: 'sem2-mep102', baseCode: 'MEP-102', name: 'Computer Graphics Lab', credits: 1.0, defaultType: 'Practical', group: 'A', defaultSemester: 2, tags: ['graphics', 'cad', 'lab'] },
  { id: 'sem2-szt148', baseCode: 'SZT-148', name: 'Biology for Engineers', credits: 3.0, defaultType: 'Theory', group: 'A', defaultSemester: 2, tags: ['biology'] },

  // ========================
  // SEMESTER 3 (22 Cr)
  // ========================
  { id: 'sem3-cst201', baseCode: 'CST-201', name: 'Computer Organization and Architecture', credits: 3.0, defaultType: 'Theory', group: 'A', defaultSemester: 3, tags: ['coa', 'architecture'] },
  { id: 'sem3-csh202', baseCode: 'CSH-202', name: 'Advanced Data Structures and Algorithms', credits: 4.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 3, tags: ['adsa', 'dsa', 'trees', 'graphs'] },
  { id: 'sem3-csh208', baseCode: 'CSH-208', name: 'Object Oriented Programming', credits: 3.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 3, tags: ['java', 'oops', 'oop'] },
  { id: 'sem3-csh204', baseCode: 'CSH-204', name: 'Database Management System', credits: 4.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 3, tags: ['dbms', 'sql'] },
  { id: 'sem3-smt241', baseCode: 'SMT-241', name: 'Probability and Statistics', credits: 4.0, defaultType: 'Theory', group: 'A', defaultSemester: 3, tags: ['pns', 'maths', 'statistics'] },
  { id: 'sem3-uct296', baseCode: 'UCT-296', name: 'Universal Human Values-2', credits: 2.0, defaultType: 'Theory', group: 'A', defaultSemester: 3, tags: ['uhv'] },
  { id: 'sem3-uci203', baseCode: 'UCI-203', name: 'Social Internship', credits: 2.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 3, tags: ['internship', 'social'] },
  { id: 'sem3-tdp211', baseCode: 'TDP-211', name: 'Soft Skills-I', credits: 1.0, defaultType: 'Practical', group: 'C', defaultSemester: 3, tags: ['soft skills', 'mng'] },
  { id: 'sem3-int221', baseCode: 'INT-221', name: 'Entrepreneur Mindset', credits: 1.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 3, tags: ['entrepreneurship', 'mindset'] },
  { id: 'sem3-rst231', baseCode: 'RST-231', name: 'Critical Inquiry', credits: 1.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 3, tags: ['critical inquiry'] },

  // ========================
  // SEMESTER 4 (27 Cr)
  // ========================
  { id: 'sem4-cst206', baseCode: 'CST-206', name: 'Software Engineering', credits: 3.0, defaultType: 'Theory', group: 'A', defaultSemester: 4, tags: ['se', 'sdlc'] },
  { id: 'sem4-cst205', baseCode: 'CST-205', name: 'Operating System', credits: 3.0, defaultType: 'Theory', group: 'A', defaultSemester: 4, tags: ['os', 'scheduling'] },
  { id: 'sem4-csp203', baseCode: 'CSP-203', name: 'Python Programming', credits: 2.0, defaultType: 'Practical', group: 'A', defaultSemester: 4, tags: ['python'] },
  { id: 'sem4-csh303', baseCode: 'CSH-303', name: 'Design and Analysis of Algorithms', credits: 4.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 4, tags: ['daa', 'algorithms'] },
  { id: 'sem4-cst2xx', baseCode: 'CST-2XX', name: 'Professional Elective-I', credits: 3.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 4, tags: ['pe1', 'elective'] },
  { id: 'sem4-csr208', baseCode: 'CSR-208', name: 'Semester Mini Project', credits: 2.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 4, tags: ['project', 'mini'] },
  { id: 'sem4-tdt292', baseCode: 'TDT-292', name: 'TPP: Aptitude-II', credits: 4.0, defaultType: 'Theory', group: 'C', defaultSemester: 4, tags: ['aptitude', 'tpp', 'mng'] },
  { id: 'sem4-tdp291', baseCode: 'TDP-291', name: 'TPP: Soft Skills-II', credits: 2.0, defaultType: 'Practical', group: 'C', defaultSemester: 4, tags: ['soft skills', 'tpp', 'mng'] },
  { id: 'sem4-cst254', baseCode: 'CST-254', name: 'NTPP: Introduction to Soft Computing', credits: 4.0, defaultType: 'Theory', group: 'A', defaultSemester: 4, tags: ['soft computing', 'ntpp', 'fuzzy'] },
  { id: 'sem4-csp256', baseCode: 'CSP-256', name: 'NTPP: Web Technologies', credits: 2.0, defaultType: 'Practical', group: 'A', defaultSemester: 4, tags: ['web', 'html', 'ntpp'] },
  { id: 'sem4-csp209', baseCode: 'CSP-209', name: 'Competitive Coding-I', credits: 1.0, defaultType: 'Practical', group: 'A', defaultSemester: 4, tags: ['cc', 'coding'] },
  { id: 'sem4-csp210', baseCode: 'CSP-210', name: 'Full Stack Development-I', credits: 2.0, defaultType: 'Practical', group: 'A', defaultSemester: 4, tags: ['fsd', 'full stack'] },

  // ========================
  // SEMESTER 5 (23 Cr Core + Batch '25 & Track Electives)
  // ========================
  { id: 'sem5-csp305', baseCode: 'CSP-305', name: 'Competitive Coding-II', credits: 2.0, defaultType: 'Practical', group: 'A', defaultSemester: 5, tags: ['cc2', 'coding'] },
  { id: 'sem5-csp304', baseCode: 'CSP-304', name: 'Full Stack Development - II', credits: 1.0, defaultType: 'Practical', group: 'A', defaultSemester: 5, tags: ['fsd2', 'full stack'] },
  { id: 'sem5-csh301', baseCode: 'CSH-301', name: 'Project Based Learning in Java', credits: 3.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 5, tags: ['java', 'pbl'] },
  { id: 'sem5-smt341', baseCode: 'SMT-341', name: 'Probability and Statistics', credits: 4.0, defaultType: 'Theory', group: 'A', defaultSemester: 5, tags: ['pns', 'maths'] },
  { id: 'sem5-cst302-cn', baseCode: 'CST-302', name: 'Computer Networks', credits: 3.0, defaultType: 'Theory', group: 'A', defaultSemester: 5, batchNote: "24 Batch", tags: ['cn', 'networks'] },
  { id: 'sem5-cst302-nm', baseCode: 'CST-302', name: 'Numerical Methods', credits: 4.0, defaultType: 'Theory', group: 'A', defaultSemester: 5, batchNote: "25 Batch Variant", tags: ['numerical', 'maths', '25 batch'] },
  { id: 'sem5-cst303-cn', baseCode: 'CST-303', name: 'Computer Networks', credits: 3.0, defaultType: 'Theory', group: 'A', defaultSemester: 5, batchNote: "25 Batch", tags: ['cn', 'networks', '25 batch'] },
  { id: 'sem5-csi305', baseCode: 'CSI-305', name: 'Summer Training', credits: 1.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 5, batchNote: "25 Batch", tags: ['training', 'internship', '25 batch'] },
  { id: 'sem5-csh305', baseCode: 'CSH-305', name: 'Fundamentals of Image Processing', credits: 4.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 5, batchNote: "25 Batch", tags: ['dip', 'image processing', '25 batch'] },
  { id: 'sem5-csh352', baseCode: 'CSH-352', name: 'PE-II: Programming in Swift (Apple)', credits: 3.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 5, tags: ['apple', 'swift', 'ios'] },
  { id: 'sem5-csp353', baseCode: 'CSP-353', name: 'PE-III: Application Design & Dev for iOS (Apple)', credits: 3.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 5, tags: ['apple', 'ios'] },
  { id: 'sem5-cst354', baseCode: 'CST-354', name: 'PE-II: Optimization Techniques for AI', credits: 3.0, defaultType: 'Theory', group: 'A', defaultSemester: 5, tags: ['aiml', 'ai'] },
  { id: 'sem5-csp355', baseCode: 'CSP-355', name: 'PE-III: Machine Learning for Computer Vision', credits: 3.0, defaultType: 'Practical', group: 'A', defaultSemester: 5, tags: ['aiml', 'cv', 'ml'] },
  { id: 'sem5-cst356', baseCode: 'CST-356', name: 'PE-II: Cloud Architecture & Virtualization', credits: 3.0, defaultType: 'Theory', group: 'A', defaultSemester: 5, tags: ['cloud'] },
  { id: 'sem5-csp357', baseCode: 'CSP-357', name: 'PE-III: Cloud DevOps & Containerization Lab', credits: 3.0, defaultType: 'Practical', group: 'A', defaultSemester: 5, tags: ['cloud', 'devops'] },
  { id: 'sem5-cst358', baseCode: 'CST-358', name: 'PE-II: Network Security & Cryptography', credits: 3.0, defaultType: 'Theory', group: 'A', defaultSemester: 5, tags: ['cyber', 'security'] },
  { id: 'sem5-csp359', baseCode: 'CSP-359', name: 'PE-III: Cyber Defense & Ethical Hacking Lab', credits: 3.0, defaultType: 'Practical', group: 'A', defaultSemester: 5, tags: ['cyber'] },
  { id: 'sem5-cst360', baseCode: 'CST-360', name: 'PE-III: IoT Network Architecture & Protocols', credits: 3.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 5, tags: ['iot'] },
  { id: 'sem5-pe2', baseCode: 'PE-2', name: 'PE-II: Big Data / Cyber Threat (NPTEL)', credits: 3.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 5, tags: ['nptel', 'pe2'] },
  { id: 'sem5-pe3', baseCode: 'PE-3', name: 'PE-III: Industry Specialization (KPIT/Salesforce/SAP/IBM)', credits: 3.0, defaultType: 'ContinuousEvaluation', group: 'A', defaultSemester: 5, tags: ['industry', 'kpit', 'salesforce', 'sap', 'ibm'] },
  { id: 'sem5-tdp311', baseCode: 'TDP-311', name: 'Soft Skills-III', credits: 2.0, defaultType: 'Practical', group: 'C', defaultSemester: 5, isExcluded: true, tags: ['soft skills', 'tpp'] },
  { id: 'sem5-tdt312', baseCode: 'TDT-312', name: 'Aptitude-III', credits: 2.0, defaultType: 'Theory', group: 'C', defaultSemester: 5, isExcluded: true, tags: ['aptitude', 'tpp'] },

  // ========================
  // SEMESTER 6 (25 Cr)
  // ========================
  { id: 'sem6-csh306', baseCode: 'CSH-306', name: 'Statistical Methods for AI', credits: 4.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 6, tags: ['ai', 'statistics'] },
  { id: 'sem6-csh307', baseCode: 'CSH-307', name: 'System Design', credits: 2.0, defaultType: 'Hybrid', group: 'A', defaultSemester: 6, tags: ['system design', 'hld', 'lld'] },
  { id: 'sem6-cst307', baseCode: 'CST-307', name: 'Theory of Computation', credits: 3.0, defaultType: 'Theory', group: 'A', defaultSemester: 6, tags: ['toc', 'automata'] },
  { id: 'sem6-pe4', baseCode: 'CST-3XX', name: 'Professional Elective-IV', credits: 3.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 6, tags: ['pe4', 'elective'] },
  { id: 'sem6-pe5', baseCode: 'CST-3XX', name: 'Professional Elective-V', credits: 3.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 6, tags: ['pe5', 'elective'] },
  { id: 'sem6-csr308', baseCode: 'CSR-308', name: 'Capstone Project-I', credits: 3.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 6, tags: ['capstone', 'project'] },
  { id: 'sem6-tdp361', baseCode: 'TDP-361', name: 'TPP: Soft Skills-IV', credits: 1.0, defaultType: 'Practical', group: 'C', defaultSemester: 6, tags: ['soft skills', 'tpp', 'mng'] },
  { id: 'sem6-tdt362', baseCode: 'TDT-362', name: 'TPP: Aptitude-IV', credits: 2.0, defaultType: 'Theory', group: 'C', defaultSemester: 6, tags: ['aptitude', 'tpp', 'mng'] },
  { id: 'sem6-cst308', baseCode: 'CST-308', name: 'NTPP: Software Project Management', credits: 3.0, defaultType: 'Theory', group: 'A', defaultSemester: 6, tags: ['spm', 'ntpp', 'management'] },
  { id: 'sem6-csp309', baseCode: 'CSP-309', name: 'Competitive Coding-III', credits: 2.0, defaultType: 'Practical', group: 'A', defaultSemester: 6, tags: ['cc3', 'coding'] },
  { id: 'sem6-csp310', baseCode: 'CSP-310', name: 'Advanced DBMS', credits: 1.0, defaultType: 'Practical', group: 'A', defaultSemester: 6, tags: ['adbms', 'dbms'] },
  { id: 'sem6-gp2', baseCode: 'GP-2', name: 'General Proficiency-II', credits: 1.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 6, tags: ['gp', 'proficiency'] },

  // ========================
  // SEMESTER 7 (17 Cr)
  // ========================
  { id: 'sem7-cst404', baseCode: 'CST-404', name: 'Parallel and Distributed Computing', credits: 3.0, defaultType: 'Theory', group: 'A', defaultSemester: 7, tags: ['pdc', 'distributed'] },
  { id: 'sem7-csh4xx', baseCode: 'CSH-4XX', name: 'Professional Elective-VI', credits: 3.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 7, tags: ['pe6', 'elective'] },
  { id: 'sem7-csr401', baseCode: 'CSR-401', name: 'Capstone Project-II', credits: 3.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 7, tags: ['capstone', 'project'] },
  { id: 'sem7-oe1', baseCode: 'OE-1', name: 'Open Elective-I', credits: 3.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 7, tags: ['open elective', 'oe1'] },
  { id: 'sem7-uct494', baseCode: 'UCT-494', name: 'Environmental Science, Waste and Disaster Management', credits: 2.0, defaultType: 'Theory', group: 'A', defaultSemester: 7, tags: ['evs', 'environment'] },
  { id: 'sem7-csi402', baseCode: 'CSI-402', name: 'Institute/Industrial Summer Training', credits: 1.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 7, tags: ['training', 'internship'] },
  { id: 'sem7-csp403', baseCode: 'CSP-403', name: 'Competitive Coding-IV', credits: 1.0, defaultType: 'Practical', group: 'A', defaultSemester: 7, tags: ['cc4', 'coding'] },
  { id: 'sem7-uct402', baseCode: 'UCT-402', name: 'Academic Writing Skills and IPR', credits: 1.0, defaultType: 'Theory', group: 'A', defaultSemester: 7, tags: ['ipr', 'writing'] },

  // ========================
  // SEMESTER 8 (12 Cr)
  // ========================
  { id: 'sem8-csh4xx', baseCode: 'CSH-4XX', name: 'Elective-VII', credits: 3.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 8, tags: ['pe7', 'elective'] },
  { id: 'sem8-csr404', baseCode: 'CSR-404', name: 'Capstone Project-III', credits: 4.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 8, tags: ['capstone', 'project'] },
  { id: 'sem8-oe2', baseCode: 'OE-2', name: 'Open Elective-II', credits: 3.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 8, tags: ['open elective', 'oe2'] },
  { id: 'sem8-uct412', baseCode: 'UCT-412', name: 'Professional Ethics', credits: 2.0, defaultType: 'Theory', group: 'A', defaultSemester: 8, tags: ['ethics'] },
  { id: 'sem8-int401', baseCode: 'INT-401', name: 'Industrial Internship Project', credits: 12.0, defaultType: 'DirectGrade', group: 'B', defaultSemester: 8, batchNote: 'Full-Sem Track (Exclude coursework if opted)', tags: ['internship', '6-month', 'project'] },
];

/**
 * Explicit ordered IDs per Semester Preset (Semesters 1–4 & 6–8; Sem 5 routes to courses.ts)
 */
export const SEMESTER_PRESETS: Record<Exclude<SemesterId, 5>, string[]> = {
  1: [
    'sem1-csh107', 'sem1-smt121', 'sem1-pch110', 'sem1-cst110',
    'sem1-sph143', 'sem1-uct103', 'sem1-ecp103', 'sem1-sph141',
  ],
  2: [
    'sem2-csh103', 'sem2-smt125', 'sem2-pch111', 'sem2-gpt121',
    'sem2-csp105', 'sem2-ech101', 'sem2-tdt152', 'sem2-csp102',
    'sem2-ecp102', 'sem2-mep102', 'sem2-szt148',
  ],
  3: [
    'sem3-cst201', 'sem3-csh202', 'sem3-csh208', 'sem3-csh204',
    'sem3-smt241', 'sem3-uct296', 'sem3-uci203', 'sem3-tdp211',
    'sem3-int221', 'sem3-rst231',
  ],
  4: [
    'sem4-cst206', 'sem4-cst205', 'sem4-csp203', 'sem4-csh303',
    'sem4-cst2xx', 'sem4-csr208', 'sem4-tdt292', 'sem4-tdp291',
    'sem4-cst254', 'sem4-csp256', 'sem4-csp209', 'sem4-csp210',
  ],
  6: [
    'sem6-csh306', 'sem6-csh307', 'sem6-cst307', 'sem6-pe4',
    'sem6-pe5', 'sem6-csr308', 'sem6-tdp361', 'sem6-tdt362',
    'sem6-cst308', 'sem6-csp309', 'sem6-csp310', 'sem6-gp2',
  ],
  7: [
    'sem7-cst404', 'sem7-csh4xx', 'sem7-csr401', 'sem7-oe1',
    'sem7-uct494', 'sem7-csi402', 'sem7-csp403', 'sem7-uct402',
  ],
  8: [
    'sem8-csh4xx', 'sem8-csr404', 'sem8-oe2', 'sem8-uct412',
    'sem8-int401',
  ],
};

/**
 * Instantiate a full Course object from a MASTER_CSE_CATALOG item
 */
export function createCourseFromCatalog(
  item: CatalogSubject,
  batchYear: BatchYear,
  customId?: string,
  isSample = false
): Course {
  const id = customId || `cat-${item.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
  const code = formatCourseCode(item.baseCode, batchYear);
  const compPrefix = `${item.id}`;

  if (item.defaultType === 'DirectGrade') {
    return {
      id,
      code,
      name: item.name,
      credits: item.credits,
      type: 'DirectGrade',
      group: item.group,
      isExcluded: item.isExcluded,
      externalName: 'Direct Grade / Certificate Score',
      externalRawMax: 100,
      externalWeightage: 100,
      externalTargetScore: isSample ? 85 : 0,
      directGrade: isSample ? 'A' : undefined,
      components: [],
    };
  }

  const isNepScheme = item.defaultSemester <= 4;
  const upperBase = item.baseCode.toUpperCase();

  if (item.defaultType === 'Practical') {
    return {
      id,
      code,
      name: item.name,
      credits: item.credits,
      type: 'Practical',
      group: item.group,
      isExcluded: item.isExcluded,
      externalName: isNepScheme ? 'External Viva / Voce' : 'External Viva / Lab Exam',
      externalRawMax: 40,
      externalWeightage: 40,
      externalTargetScore: isSample ? 34 : 0,
      components: item.tags?.includes('soft skills')
        ? createSoftSkillsComponents(compPrefix, isSample)
        : isNepScheme
          ? createNepPracticalComponents(compPrefix, isSample)
          : createStandardPracticalComponents(compPrefix, isSample),
    };
  }

  if (item.defaultType === 'Hybrid') {
    return {
      id,
      code,
      name: item.name,
      credits: item.credits,
      type: 'Hybrid',
      group: item.group,
      isExcluded: item.isExcluded,
      externalName: isNepScheme ? 'End Term Theory Exam' : 'End Term Hybrid Theory',
      externalRawMax: 60,
      externalWeightage: isNepScheme ? 25 : 30,
      externalTargetScore: isSample ? 48 : 0,
      components: isNepScheme
        ? createNepHybridComponents(compPrefix, isSample)
        : createStandardHybridComponents(compPrefix, isSample),
    };
  }

  if (item.defaultType === 'ContinuousEvaluation') {
    return {
      id,
      code,
      name: item.name,
      credits: item.credits,
      type: 'ContinuousEvaluation',
      group: item.group,
      isExcluded: item.isExcluded,
      externalName: '100% Continuous Evaluation (No External Exam)',
      externalRawMax: 0,
      externalWeightage: 0,
      externalTargetScore: 0,
      components: createContinuousInternalComponents(compPrefix, isSample),
    };
  }

  // Semesters 1-4 NEP MCQ & Theory Models
  if (isNepScheme) {
    if (upperBase.startsWith('UCT-')) {
      return {
        id,
        code,
        name: item.name,
        credits: item.credits,
        type: 'Theory',
        group: item.group,
        isExcluded: item.isExcluded,
        externalName: 'External Theory',
        externalRawMax: 60,
        externalWeightage: 60,
        externalTargetScore: isSample ? 48 : 0,
        components: createUctMcqComponents(compPrefix, isSample),
      };
    }

    if (upperBase === 'CST-110') {
      return {
        id,
        code,
        name: item.name,
        credits: item.credits,
        type: 'Theory',
        group: item.group,
        isExcluded: item.isExcluded,
        externalName: 'External Theory',
        externalRawMax: 60,
        externalWeightage: 50,
        externalTargetScore: isSample ? 45 : 0,
        components: createPathwayMcqComponents(compPrefix, isSample),
      };
    }

    return {
      id,
      code,
      name: item.name,
      credits: item.credits,
      type: 'Theory',
      group: item.group,
      isExcluded: item.isExcluded,
      externalName: 'External Theory',
      externalRawMax: 60,
      externalWeightage: 50,
      externalTargetScore: isSample ? 45 : 0,
      components: createNepTheoryComponents(compPrefix, isSample),
    };
  }

  // Standard Theory (40/60) for Semesters 5-8
  return {
    id,
    code,
    name: item.name,
    credits: item.credits,
    type: 'Theory',
    group: item.group,
    isExcluded: item.isExcluded,
    externalName: 'External Theory',
    externalRawMax: 60,
    externalWeightage: 60,
    externalTargetScore: isSample ? 48 : 0,
    components: createStandardTheoryComponents(compPrefix, isSample),
  };
}

/**
 * Load courses for any BE CSE Semester (1–8) and Batch ('24' | '25').
 * Semester 5 strictly preserves INITIAL_BLANK_COURSES and all 9 CohortTracks.
 */
export function getCoursesForSemester(
  semester: SemesterId,
  batchYear: BatchYear,
  trackId: CohortTrackId = 'general',
  isSample = false
): Course[] {
  if (semester === 5) {
    const sem5Courses =
      trackId === 'general'
        ? isSample
          ? SAMPLE_CSE_COURSES
          : INITIAL_BLANK_COURSES
        : getCoursesForTrack(trackId, isSample);

    if (batchYear === '24') {
      return sem5Courses;
    }

    // Format standard codes cleanly with active batch prefix while preserving everything else
    return sem5Courses.map(c => ({
      ...c,
      code: formatCourseCode(c.code, batchYear),
    }));
  }

  const presetIds = SEMESTER_PRESETS[semester];
  const result: Course[] = [];
  for (const catId of presetIds) {
    const item = MASTER_CSE_CATALOG.find(m => m.id === catId);
    if (item) {
      result.push(createCourseFromCatalog(item, batchYear, `course-${item.id}`, isSample));
    }
  }
  return result;
}

/**
 * Update batch prefix ('24' <-> '25') across already-loaded courses while preserving marks & swaps.
 */
export function applyBatchYearToCourses(courses: Course[], batchYear: BatchYear): Course[] {
  return courses.map(c => ({
    ...c,
    code: formatCourseCode(c.code, batchYear),
  }));
}

/**
 * Lookup catalog subject by year-agnostic code or partial name (used by CUIMS auto-discovery parser).
 */
export function findCatalogSubjectByLine(line: string): CatalogSubject | null {
  const codeMatch = line.match(/(?:\b(?:\d{2})?[a-z]{2,3}[-_]?(?:\d{3}|[234]xx|xxx)\b|\b(?:pe|oe|gp)[-_]?[a-z0-9]+\b)/i);
  if (codeMatch) {
    const key = toYearAgnosticKey(codeMatch[0]);
    const exactBase = MASTER_CSE_CATALOG.find(item => toYearAgnosticKey(item.baseCode) === key);
    if (exactBase) return exactBase;
  }

  const hasMarksOnLine = line.match(/\d+(?:\.\d+)?/g);
  if (!hasMarksOnLine || hasMarksOnLine.length === 0) {
    const lineClean = line.toLowerCase();
    for (const item of MASTER_CSE_CATALOG) {
      if (item.name.length >= 6 && lineClean.includes(item.name.toLowerCase())) {
        return item;
      }
    }
  }

  return null;
}
