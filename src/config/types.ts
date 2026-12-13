// Data-driven business configuration: every institute type is a *template* (plain data) that is resolved into an InstituteConfig.
// Screens never ask "is this a school?"; they ask the resolved config (modules, terms, fields, widgets, ...).

export type TemplateId = 'school' | 'academy' | 'coaching' | 'tuition' | 'computer' | 'language' | 'custom';

export type ModuleId =
  | 'students' | 'academics' | 'attendance' | 'fees' | 'exams' | 'staff' | 'finance'
  | 'timetable' | 'homework' | 'announcements' | 'events' | 'certificates' | 'promotion' | 'reports';

export type FieldType = 'text' | 'phone' | 'number' | 'date' | 'select' | 'textarea' | 'switch';

/** One admission form field. `core` fields are stored in student columns, the rest in students.extra (JSON). */
export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  enabled: boolean;
  required?: boolean;
  options?: string[];
  /** core fields can be hidden only when not locked */
  locked?: boolean;
  core?: boolean;
  custom?: boolean;
}

export interface Terms {
  student: string; students: string;
  guardian: string;
  parent: string; parents: string;   // top level of the academic structure: Class / Course / Level / Program
  child: string; children: string;   // second level: Section / Batch
  session: string;
  teacher: string; teachers: string;
  fee: string; admission: string;
  exam: string;
  roll: string;
}

export interface Structure {
  /** Is the second level (section / batch) used at all? */
  useChildren: boolean;
  /** Student is enrolled into the child when it exists, otherwise into the parent. */
  childRequired: boolean;
  parentExamples: string[];
  childExamples: string[];
}

export type FeeFrequency = 'once' | 'monthly' | 'quarterly' | 'yearly';
export interface FeeItemTemplate { title: string; kind: 'admission' | 'tuition' | 'course' | 'other'; amount: number; frequency: FeeFrequency; installments?: number; intervalMonths?: number; dueDay?: number }
export interface FeePlanTemplate { name: string; description: string; items: FeeItemTemplate[] }

export interface GradeBand { min: number; grade: string; gpa: number; remark: string }

export interface AttendanceRules {
  /** Late counts as present in percentages */
  lateAsPresent: boolean;
  /** Leave (approved) is excluded from the percentage denominator */
  leaveExcluded: boolean;
  /** Warn when a student's monthly attendance falls below this percent (0 = off) */
  minPercent: number;
  /** Which weekdays are working days (0 = Sunday ... 6 = Saturday) */
  workingDays: number[];
  /** daily = one register per day; session = one register per class / batch meeting (same data model) */
  mode: 'daily' | 'session';
}

export interface MetricId { id: string }

export interface TemplateDef {
  id: TemplateId;
  name: string;
  tagline: string;
  icon: string; // Ionicons name
  modules: ModuleId[];
  terms: Terms;
  structure: Structure;
  admissionFields: FieldDef[];
  feePlans: FeePlanTemplate[];
  attendance: AttendanceRules;
  grading: { scale: GradeBand[]; passPercent: number; failOnSubject: boolean };
  /** Ordered dashboard metric ids (first four are shown). */
  metrics: string[];
  /** Ordered widget ids shown on the dashboard. */
  widgets: string[];
  quickActions: string[];
  reports: string[];
  expenseCategories: string[];
  incomeCategories: string[];
  /** Business specific extra settings (key -> default value), editable in Settings > Business. */
  extra: Record<string, string>;
  regPrefix: string;
  certificateKinds: string[];
  sessionExample: string;
}

export interface InstituteConfig {
  v: 1;
  setupDone: boolean;
  name: string;
  address: string;
  phone: string;
  logo: string;
  templateId: TemplateId;
  currency: string;
  regPrefix: string;
  modules: Record<ModuleId, boolean>;
  terms: Terms;
  structure: Structure;
  admissionFields: FieldDef[];
  attendance: AttendanceRules;
  grading: { scale: GradeBand[]; passPercent: number; failOnSubject: boolean };
  metrics: string[];
  widgets: Record<string, boolean>;
  widgetOrder: string[];
  quickActions: string[];
  reports: string[];
  expenseCategories: string[];
  incomeCategories: string[];
  extra: Record<string, string>;
  certificateKinds: string[];
  receiptFooter: string;
  receiptPrefix: string;
  lastBackupAt: number;
}
