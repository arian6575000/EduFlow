import type { ModuleId } from './types';

export interface ModuleDef {
  id: ModuleId;
  label: string;
  icon: string; // Ionicons name
  description: string;
  requires: ModuleId[];
  /** Core modules cannot be switched off. */
  core?: boolean;
  route: string;
}

export const MODULES: Record<ModuleId, ModuleDef> = {
  students: { id: 'students', label: 'Students', icon: 'people', description: 'Admission, profiles, guardians, enrollment history', requires: [], core: true, route: '/(tabs)/students' },
  academics: { id: 'academics', label: 'Academics', icon: 'school', description: 'Sessions, classes / courses, sections / batches, subjects', requires: [], core: true, route: '/academics' },
  attendance: { id: 'attendance', label: 'Attendance', icon: 'checkmark-done', description: 'Daily or batch attendance, monthly summaries', requires: ['academics'], route: '/(tabs)/attendance' },
  fees: { id: 'fees', label: 'Fee Management', icon: 'wallet', description: 'Fee plans, installments, discounts, receipts, dues', requires: [], route: '/(tabs)/finance' },
  exams: { id: 'exams', label: 'Examinations', icon: 'ribbon', description: 'Exams, marks, grades, report cards', requires: ['academics'], route: '/exams' },
  staff: { id: 'staff', label: 'Staff', icon: 'id-card', description: 'Teachers, staff attendance, salary records', requires: [], route: '/staff' },
  finance: { id: 'finance', label: 'Income & Expenses', icon: 'stats-chart', description: 'Other income, expenses, financial summary', requires: [], route: '/finance/summary' },
  timetable: { id: 'timetable', label: 'Timetable', icon: 'calendar', description: 'Weekly class timetable', requires: ['academics'], route: '/academics/timetable' },
  homework: { id: 'homework', label: 'Homework', icon: 'book', description: 'Homework and assignments', requires: ['academics'], route: '/homework' },
  announcements: { id: 'announcements', label: 'Announcements', icon: 'megaphone', description: 'Notices for students and staff', requires: [], route: '/announcements' },
  events: { id: 'events', label: 'Events', icon: 'calendar-number', description: 'Events, holidays, activities', requires: [], route: '/events' },
  certificates: { id: 'certificates', label: 'Certificates', icon: 'medal', description: 'Course, character and leaving certificates', requires: [], route: '/certificates' },
  promotion: { id: 'promotion', label: 'Student Promotion', icon: 'trending-up', description: 'Move students to the next class / level', requires: ['academics'], route: '/promotion' },
  reports: { id: 'reports', label: 'Reports', icon: 'document-text', description: 'Printable reports and PDF export', requires: [], route: '/reports' },
};

export const MODULE_ORDER: ModuleId[] = ['students', 'academics', 'attendance', 'fees', 'exams', 'staff', 'finance', 'timetable', 'homework', 'announcements', 'events', 'certificates', 'promotion', 'reports'];

/** Quick actions: each needs a module (all must be enabled) and opens a route. */
export interface ActionDef { id: string; label: string; icon: string; module: ModuleId; route: string }
export const ACTIONS: Record<string, ActionDef> = {
  admit: { id: 'admit', label: 'New admission', icon: 'person-add', module: 'students', route: '/student/form' },
  attendance: { id: 'attendance', label: 'Mark attendance', icon: 'checkmark-done', module: 'attendance', route: '/(tabs)/attendance' },
  collectFee: { id: 'collectFee', label: 'Collect fee', icon: 'cash', module: 'fees', route: '/fees/collect' },
  receipts: { id: 'receipts', label: 'Receipts', icon: 'receipt', module: 'fees', route: '/fees/receipts' },
  dues: { id: 'dues', label: 'Pending dues', icon: 'alert-circle', module: 'fees', route: '/fees/dues' },
  addExam: { id: 'addExam', label: 'Create exam', icon: 'ribbon', module: 'exams', route: '/exams' },
  announce: { id: 'announce', label: 'Announcement', icon: 'megaphone', module: 'announcements', route: '/announcements' },
  expense: { id: 'expense', label: 'Add expense', icon: 'trending-down', module: 'finance', route: '/finance/expenses' },
  homework: { id: 'homework', label: 'Homework', icon: 'book', module: 'homework', route: '/homework' },
  timetable: { id: 'timetable', label: 'Timetable', icon: 'calendar', module: 'timetable', route: '/academics/timetable' },
  reports: { id: 'reports', label: 'Reports', icon: 'document-text', module: 'reports', route: '/reports' },
  students: { id: 'students', label: 'All students', icon: 'people', module: 'students', route: '/(tabs)/students' },
};

export interface ReportDef { id: string; label: string; icon: string; module: ModuleId; description: string }
export const REPORTS: Record<string, ReportDef> = {
  fee_collection: { id: 'fee_collection', label: 'Fee collection', icon: 'cash', module: 'fees', description: 'Receipts collected in a date range' },
  dues: { id: 'dues', label: 'Outstanding dues', icon: 'alert-circle', module: 'fees', description: 'Students with unpaid fees' },
  attendance_monthly: { id: 'attendance_monthly', label: 'Monthly attendance', icon: 'checkmark-done', module: 'attendance', description: 'Per student present / absent summary' },
  student_list: { id: 'student_list', label: 'Student list', icon: 'people', module: 'students', description: 'Enrolled students by class / batch' },
  admissions: { id: 'admissions', label: 'Admissions', icon: 'person-add', module: 'students', description: 'New admissions in a date range' },
  income_expense: { id: 'income_expense', label: 'Income & expense', icon: 'stats-chart', module: 'finance', description: 'Monthly financial summary' },
  exam_results: { id: 'exam_results', label: 'Exam results', icon: 'ribbon', module: 'exams', description: 'Result sheet of an exam' },
  staff_salary: { id: 'staff_salary', label: 'Salary sheet', icon: 'id-card', module: 'staff', description: 'Salary records for a month' },
};
