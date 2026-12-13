// Configuration engine: template + user overrides -> InstituteConfig, plus pure helpers used by every screen.
import { MODULE_ORDER, MODULES, ACTIONS, REPORTS } from './modules';
import { TEMPLATES } from './templates';
import type { FieldDef, InstituteConfig, ModuleId, Structure, TemplateId, Terms } from './types';

export const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export interface WidgetDef { id: string; label: string; description: string; requires: ModuleId[] }
export const WIDGETS: Record<string, WidgetDef> = {
  metrics: { id: 'metrics', label: 'Key numbers', description: 'Four context-aware tiles', requires: [] },
  quickActions: { id: 'quickActions', label: 'Quick actions', description: 'Frequent tasks in one tap', requires: [] },
  attendanceToday: { id: 'attendanceToday', label: "Today's attendance", description: 'Present / absent / late for today', requires: ['attendance'] },
  feeOverview: { id: 'feeOverview', label: 'Fee collection', description: 'This month collected vs dues', requires: ['fees'] },
  pendingDues: { id: 'pendingDues', label: 'Pending dues', description: 'Students with the highest dues', requires: ['fees'] },
  upcoming: { id: 'upcoming', label: 'Upcoming', description: 'Exams and events coming up', requires: [] },
  todaysClasses: { id: 'todaysClasses', label: "Today's classes", description: 'Timetable for today', requires: ['timetable'] },
  recent: { id: 'recent', label: 'Recent activity', description: 'Latest admissions, payments and more', requires: [] },
};

export interface MetricDef { id: string; label: (t: Terms, structure: Structure) => string; icon: string; tone: 'lavender' | 'mint' | 'peach' | 'sky' | 'rose'; requires: ModuleId[]; route?: string }
export const METRICS: Record<string, MetricDef> = {
  students: { id: 'students', label: (t) => `Active ${t.students.toLowerCase()}`, icon: 'people', tone: 'lavender', requires: [], route: '/(tabs)/students' },
  attendanceToday: { id: 'attendanceToday', label: () => 'Present today', icon: 'checkmark-done', tone: 'mint', requires: ['attendance'], route: '/(tabs)/attendance' },
  feeMonth: { id: 'feeMonth', label: () => 'Collected this month', icon: 'cash', tone: 'sky', requires: ['fees'], route: '/fees/receipts' },
  dues: { id: 'dues', label: () => 'Pending dues', icon: 'alert-circle', tone: 'rose', requires: ['fees'], route: '/fees/dues' },
  units: { id: 'units', label: (t, st) => `Active ${(st.useChildren ? t.children : t.parents).toLowerCase()}`, icon: 'albums', tone: 'peach', requires: ['academics'], route: '/academics/units' },
  classesToday: { id: 'classesToday', label: () => "Today's classes", icon: 'time', tone: 'peach', requires: ['timetable'], route: '/academics/timetable' },
  upcomingExams: { id: 'upcomingExams', label: (t) => `Upcoming ${t.exam.toLowerCase()}s`, icon: 'ribbon', tone: 'lavender', requires: ['exams'], route: '/exams' },
  staff: { id: 'staff', label: () => 'Staff members', icon: 'id-card', tone: 'sky', requires: ['staff'], route: '/staff' },
  expensesMonth: { id: 'expensesMonth', label: () => 'Expenses this month', icon: 'trending-down', tone: 'rose', requires: ['finance'], route: '/finance/expenses' },
  admissionsMonth: { id: 'admissionsMonth', label: () => 'New this month', icon: 'person-add', tone: 'mint', requires: ['students'] },
};

/** Enable / disable with dependency handling: turning a module on pulls in what it needs, turning one off turns off its dependents. */
export function setModule(modules: Record<ModuleId, boolean>, id: ModuleId, on: boolean): Record<ModuleId, boolean> {
  const m = { ...modules };
  if (MODULES[id].core && !on) return m;
  if (on) {
    const turnOn = (x: ModuleId) => { if (m[x]) return; m[x] = true; MODULES[x].requires.forEach(turnOn); };
    turnOn(id);
  } else {
    m[id] = false;
    let changed = true;
    while (changed) {
      changed = false;
      for (const x of MODULE_ORDER) if (m[x] && MODULES[x].requires.some((r) => !m[r])) { m[x] = false; changed = true; }
    }
  }
  return m;
}

export function modulesFrom(list: ModuleId[]): Record<ModuleId, boolean> {
  let m = Object.fromEntries(MODULE_ORDER.map((id) => [id, MODULES[id].core === true])) as Record<ModuleId, boolean>;
  for (const id of list) m = setModule(m, id, true);
  return m;
}

export function buildConfig(templateId: TemplateId, base?: Partial<Pick<InstituteConfig, 'name' | 'address' | 'phone' | 'logo' | 'currency' | 'setupDone' | 'receiptFooter' | 'receiptPrefix' | 'lastBackupAt'>>): InstituteConfig {
  const t = TEMPLATES[templateId];
  return {
    v: 1, setupDone: false, name: '', address: '', phone: '', logo: '', currency: 'Rs', receiptFooter: 'Thank you. This is a computer generated receipt.', receiptPrefix: 'RC', lastBackupAt: 0,
    ...base,
    templateId, regPrefix: t.regPrefix, modules: modulesFrom(t.modules), terms: clone(t.terms), structure: clone(t.structure),
    admissionFields: clone(t.admissionFields), attendance: clone(t.attendance), grading: clone(t.grading), metrics: [...t.metrics],
    widgets: Object.fromEntries(t.widgets.map((w) => [w, true])), widgetOrder: [...t.widgets], quickActions: [...t.quickActions], reports: [...t.reports],
    expenseCategories: [...t.expenseCategories], incomeCategories: [...t.incomeCategories], extra: { ...t.extra }, certificateKinds: [...t.certificateKinds],
  };
}

/** Fill anything missing in a stored config (older versions, partial saves) from its template. Never throws. */
export function normalizeConfig(raw: unknown): InstituteConfig {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<InstituteConfig>;
  const id: TemplateId = r.templateId && TEMPLATES[r.templateId] ? r.templateId : 'custom';
  const def = buildConfig(id, {});
  const cfg: InstituteConfig = { ...def, ...r, templateId: id };
  cfg.modules = { ...def.modules, ...(r.modules || {}) };
  for (const m of MODULE_ORDER) if (MODULES[m].core) cfg.modules[m] = true;
  // dependencies must hold even if the stored data was edited
  for (const m of MODULE_ORDER) if (cfg.modules[m] && MODULES[m].requires.some((q) => !cfg.modules[q])) cfg.modules = setModule(cfg.modules, m, true);
  cfg.terms = { ...def.terms, ...(r.terms || {}) };
  cfg.structure = { ...def.structure, ...(r.structure || {}) };
  cfg.attendance = { ...def.attendance, ...(r.attendance || {}) };
  cfg.grading = { ...def.grading, ...(r.grading || {}) };
  cfg.admissionFields = Array.isArray(r.admissionFields) && r.admissionFields.length ? r.admissionFields : def.admissionFields;
  // every core/locked field of the template must exist and locked ones stay enabled
  for (const f of def.admissionFields) if (f.core && !cfg.admissionFields.some((x) => x.key === f.key)) cfg.admissionFields.push(f);
  cfg.admissionFields = cfg.admissionFields.map((f) => (f.locked ? { ...f, enabled: true } : f));
  cfg.widgets = { ...def.widgets, ...(r.widgets || {}) };
  cfg.widgetOrder = Array.isArray(r.widgetOrder) && r.widgetOrder.length ? r.widgetOrder : def.widgetOrder;
  cfg.metrics = Array.isArray(r.metrics) && r.metrics.length ? r.metrics : def.metrics;
  cfg.extra = { ...def.extra, ...(r.extra || {}) };
  return cfg;
}

/** Switch business type but keep identity, name, currency and every record. Terms / fields / widgets come from the new template. */
export function applyTemplate(cfg: InstituteConfig, templateId: TemplateId): InstituteConfig {
  const { name, address, phone, logo, currency, setupDone, receiptFooter, receiptPrefix, lastBackupAt } = cfg;
  const next = buildConfig(templateId, { name, address, phone, logo, currency, setupDone, receiptFooter, receiptPrefix, lastBackupAt });
  // keep custom (user-added) admission fields
  next.admissionFields = [...next.admissionFields, ...cfg.admissionFields.filter((f) => f.custom && !next.admissionFields.some((x) => x.key === f.key))];
  return next;
}

// ---------------------------------------------------------------- selectors (pure)
export const hasModule = (cfg: InstituteConfig, id: ModuleId) => !!cfg.modules[id];
export const enabledFields = (cfg: InstituteConfig): FieldDef[] => cfg.admissionFields.filter((f) => f.enabled);
export const dashboardWidgets = (cfg: InstituteConfig): string[] =>
  cfg.widgetOrder.filter((id) => WIDGETS[id] && cfg.widgets[id] !== false && WIDGETS[id].requires.every((m) => hasModule(cfg, m)));
export const dashboardMetrics = (cfg: InstituteConfig, n = 4): string[] =>
  cfg.metrics.filter((id) => METRICS[id] && METRICS[id].requires.every((m) => hasModule(cfg, m))).slice(0, n);
export const quickActions = (cfg: InstituteConfig) => cfg.quickActions.map((id) => ACTIONS[id]).filter((a) => a && hasModule(cfg, a.module));
export const availableReports = (cfg: InstituteConfig) => cfg.reports.map((id) => REPORTS[id]).filter((r) => r && hasModule(cfg, r.module));

export interface Tabs { attendance: boolean; finance: boolean }
export const visibleTabs = (cfg: InstituteConfig): Tabs => ({ attendance: hasModule(cfg, 'attendance'), finance: hasModule(cfg, 'fees') || hasModule(cfg, 'finance') });

/** Add a custom admission field. Key is derived from the label and made unique. */
export function addCustomField(cfg: InstituteConfig, label: string, type: FieldDef['type'], options?: string[]): InstituteConfig {
  const base = 'x_' + (label.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'field');
  let key = base; let i = 2;
  while (cfg.admissionFields.some((f) => f.key === key)) key = `${base}_${i++}`;
  return { ...cfg, admissionFields: [...cfg.admissionFields, { key, label: label.trim(), type, enabled: true, custom: true, options }] };
}

export function gradeFor(percent: number, scale: InstituteConfig['grading']['scale']) {
  const sorted = [...scale].sort((a, b) => b.min - a.min);
  return sorted.find((b) => percent >= b.min) || sorted[sorted.length - 1];
}

/** Label used for an enrollable unit: "Class 5 - A" or just "MDCAT". */
export const unitLabel = (u: { name: string; parentName?: string | null }) => (u.parentName ? `${u.parentName} - ${u.name}` : u.name);
