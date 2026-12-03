# 🎓 CU GradePulse | CUIMS Academic Intelligence Platform (Semesters 1–8)

[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Offline First](https://img.shields.io/badge/Privacy-100%25%20Client--Side-00C853?style=for-the-badge&logo=shield&logoColor=white)](#-privacy--zero-login-security)
[![License](https://img.shields.io/badge/License-MIT-F50057?style=for-the-badge)](LICENSE)

> **Real-time SGPA & CGPA simulator, relative cutoff studio, CUIMS smart parser, and exam target engine built for Chandigarh University BE CSE students across Semesters 1 to 8 (Batches `'23`–`'26`).**

---

## 💡 Why CU GradePulse?

Chandigarh University students face four recurring grading questions before and after end-term exams:
1. **Weighted Internal Scaling Confusion**: CUIMS stores raw marks out of varied maximums (Worksheets out of 30, MSTs out of 20, Surprise tests out of 12, Quizzes out of 4) across NEP (`75/25`, `50/50`) and Standard (`70/30`, `40/60`) schemes.
2. **Relative Cutoff Shifts**: Cutoffs shift by paper difficulty, leaving students unsure where their weighted score lands across CU's 8-tier scale (`A+`, `A`, `B+`, `B`, `C+`, `C`, `D`, `F`).
3. **Borderline & Ceiling Blindspots**: Students don't know if pushing slightly harder jumps them up a grade (`+3 ext → A`) or if their internal cap already locks their maximum grade (`Even 60/60 stays B+`).
4. **Night-Before-Exam Pass Anxiety**: Knowing the exact minimum external score needed (`Need X/60 to pass`) to stay safely above `40/100` and avoid a backlog.

**CU GradePulse answers all four live on desktop and mobile.**

---

## 🔥 Core Platform Features

### 🎓 1. All-Semesters Onboarding Hub (Sem 1–8 & Batches `'23`–`'26`)
- **Universal Neutral Entry Gate**: No forced default semester—pick your exact Batch (`'26` 1st Yr, `'25` 2nd Yr, `'24` 3rd Yr, `'23` 4th Yr) or Semester (`Sem 1` to `Sem 8`) immediately on launch.
- **Full Curriculum Coverage**: Pre-configured subjects, credit weights, and internal/external splits for every CSE semester, including NEP 75/25 & 50/50 patterns (`Sem 1–2`) and Standard 70/30 & 40/60 (`Sem 3–8`).
- **Quick Card Wizard (`Step-by-Step` or `Direct Subject Pick`)**: Jump straight to any subject from the hub, switch cards via left/right icons or `←` / `→` arrow keys, or open the **Flight Plan Summary** and **Dashboard** anytime.

### ⚡ 2. CUIMS Smart Paste (Desktop & Mobile)
- **Single-Subject & Full-Semester Parsing**: Paste copied CUIMS marks tables from desktop tabs or multi-line mobile browser selections (`Obtained / Max` slash notation like `8.5/10`, `29/30`, `16/20`).
- Automatically maps quizzes, assignments, MSTs, practical worksheets, and attendance without manual entry.

### 🔒 3. Always-Visible Quick Grade Lock (`SGPA Play`)
- Tap any letter chip (`A+`, `A`, `B+`, `B`, `C+`, `C`, `D`, `F`) right on any Dashboard Bento card or Wizard subject card to lock a gut-feeling grade.
- Top **SGPA** and cumulative **CGPA** update immediately while keeping your underlying component marks preserved (`Unlock` or editing marks restores normal calculation).

### 🎯 4. Next-Grade Nudge, Mathematical Ceiling & Pass Floor Guard
- **Next-Grade Nudge**: Shows the exact external delta needed to hit the next grade and its exact SGPA boost (e.g., `+3 ext → A (+0.16 SGPA)`) with 1-tap snap.
- **Mathematical Ceiling Alert**: Tells you honestly when `100%` external still cannot raise the grade (`Max B+ • Even 60/60 stays B+`).
- **Backlog / Pass Floor Guard**: Automatically warns low-internal subjects with a 1-tap `Need X/60 to pass` badge or a crimson `Red zone` alert if passing is out of reach.
- **Inline 1-Tap `Snap:` Chips & Slider**: Slide external targets (`0` to `max`) or snap straight to `B+`, `A`, or `A+`.

### 🎛️ 5. CU 8-Tier Cutoff Matrix & Custom Cutoff Studio
CU GradePulse uses CU BE CSE's official **8-tier grading scale** (`A+ = 10`, `A = 9`, `B+ = 8`, `B = 7`, `C+ = 6`, `C = 5`, `D = 4`, `F = 0`):
- **Standard (`95+`)**: `A+ ≥ 95`, `A ≥ 88`, `B+ ≥ 78`, `B ≥ 68`, `C+ ≥ 58`, `C ≥ 50`, `D ≥ 40`
- **Strict (`96+`)**: `A+ ≥ 96`, `A ≥ 90`, `B+ ≥ 80`, `B ≥ 70`, `C+ ≥ 60`, `C ≥ 50`, `D ≥ 40`
- **Lenient (`91+`)**: `A+ ≥ 91`, `A ≥ 84`, `B+ ≥ 74`, `B ≥ 64`, `C+ ≥ 54`, `C ≥ 45`, `D ≥ 40`
- **Per-Course & Global Overrides**: Customize cutoffs per individual course in `CourseCutoffStudio` / `CourseDetailModal` or globally in `GradeCutoffModal`.

### 📐 6. Assessment Scheme Support & Course Studio
- **Theory (`40/60` & NEP `50/50`)**: MST-1, MST-2, Assignment/PBL, Surprise Test, Quiz, Attendance + End-Term Theory.
- **Practical (`60/40` & NEP `50/50`)**: Lab Worksheets / Experiments, Practical MST + External Practical / Viva.
- **Hybrid (`70/30` & NEP `75/25`)**: Worksheets, Practical Evaluations, Practical MST, Hybrid MST-1/2, Assignment, Surprise Test, Quiz, Attendance + External Theory/Viva.
- **Continuous Evaluation (`100% Internal`)**: Milestone reviews, projects, and viva (`0` external exam), including Industry Specialization tracks.
- **Direct Grade (`Group B`)**: Direct letter selector (`A+..F`) for NPTEL / MOOC & proficiency credits.
- **Full Editing, Swapping & Adjacent Sem Suggestions**: Edit course name, code, credits, or splits (`EditCourseModal`), swap cross-semester courses (`SwapSubjectModal`), and include/exclude any subject (`SGPA` / `Excl`).

### 🧭 7. Sem 5 Elective Cohort Track Switcher
- Switch across all 9 Sem 5 specialization tracks (**Core Electives Set F**, **Apple**, **IoT**, **ML & AI**, **Industry Integration Set E**, **Cloud & DevOps**, **Cyber Security**, **Dual NPTEL MOOC**, and **Custom**) while preserving core internal marks.

### 🔮 8. Cumulative CGPA Forecaster, Scorecard & Command Palette
- **CGPA Forecaster**: Auto-populates default prior completed credits by semester (`0` for Sem 1 up to `141` for Sem 8) and forecasts net CGPA change live on both Dashboard and Forecast modal.
- **Scorecard Export**: Generate high-resolution PNG / printable reports via `html-to-image`.
- **Command Palette (`Cmd/Ctrl + K`) & Mobile Bottom Dock**: Instant keyboard actions on desktop and thumb-friendly dock navigation on phones.

---

## 🔒 Privacy & Zero-Login Security
- **100% Client-Side**: Zero accounts, passwords, or CUIMS logins required.
- **Clean Session Start**: Clears cached marks on fresh reload (`localStorage.clear()` / `sessionStorage.clear()`) so shared devices never leak student scores.
- **Feedback & Hearts**: Optional anonymous feedback and heart counter powered by `ntfy.sh`.

---

## 🧮 Mathematical Formulation

1. **Component Weightage Scaling**
   $$\text{Weighted Score} = \left(\frac{\text{Raw Obtained}}{\text{Raw Max}}\right) \times \text{Weightage}$$
2. **Total Subject Score**
   $$\text{Total} = \sum \text{Weighted Internal} + \left(\frac{\text{External Obtained}}{\text{External Max}}\right) \times \text{External Weightage}$$
3. **SGPA (Excluding Disallowed / Excluded Courses)**
   $$\text{SGPA} = \frac{\sum (\text{Credits}_i \times \text{Grade Point}_i)}{\sum \text{Credits}_i}$$
4. **Projected CGPA**
   $$\text{CGPA}_{\text{New}} = \frac{(\text{CGPA}_{\text{Prev}} \times \text{Credits}_{\text{Prev}}) + (\text{SGPA}_{\text{Current}} \times \text{Credits}_{\text{Current}})}{\text{Credits}_{\text{Prev}} + \text{Credits}_{\text{Current}}}$$

---

## 💻 Tech Stack & Project Structure

- **Frontend**: React 18, TypeScript 5.6, Vite 5
- **Styling & Motion**: Tailwind CSS 3.4, Framer Motion 11, Lucide Icons, Canvas Confetti
- **Utilities**: `html-to-image` (scorecard export), `@vercel/analytics`
- **Modular Wizard Architecture**:
  - `src/components/SemesterSetupWizard.tsx` (Orchestrator)
  - `src/components/wizard/WizardHeader.tsx`, `WizardSemesterGate.tsx`, `WizardSubjectHub.tsx`, `WizardSubjectCard.tsx`, `WizardFlightPlanSummary.tsx`, `WizardSubjectReportModal.tsx`, `wizardUtils.ts`

---

## 🚀 Local Development

```bash
git clone https://github.com/anujku-09/cu-gradepulse.git
cd cu-gradepulse
npm install
npm run dev
npm run build
```

---

Built with ❤️ for the Chandigarh University CSE Community.
