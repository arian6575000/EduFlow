import assert from 'node:assert/strict';
import { TEMPLATES, TEMPLATE_ORDER } from '../src/config/templates';
import { MODULES, MODULE_ORDER } from '../src/config/modules';
import { addCustomField, applyTemplate, availableReports, buildConfig, dashboardMetrics, dashboardWidgets, gradeFor, normalizeConfig, quickActions, setModule, visibleTabs } from '../src/config/engine';

// every template resolves, modules satisfy dependencies, core modules always on
for (const id of TEMPLATE_ORDER) {
  const c = buildConfig(id);
  for (const m of MODULE_ORDER) {
    if (MODULES[m].core) assert.equal(c.modules[m], true, `${id}: core ${m}`);
    if (c.modules[m]) for (const r of MODULES[m].requires) assert.equal(c.modules[r], true, `${id}: ${m} needs ${r}`);
  }
  assert.ok(c.admissionFields.find((f) => f.key === 'name' && f.enabled && f.locked), `${id}: name field`);
  assert.ok(dashboardMetrics(c).length >= 3, `${id}: metrics`);
  assert.ok(dashboardWidgets(c).includes('metrics'), `${id}: widgets`);
  assert.ok(quickActions(c).length >= 3, `${id}: quick actions`);
  assert.ok(availableReports(c).length >= 3, `${id}: reports`);
  const bands = c.grading.scale.map((b) => b.min); assert.equal(Math.min(...bands), 0, `${id}: scale reaches 0`);
}
// templates really differ
assert.equal(buildConfig('school').terms.parent, 'Class');
assert.equal(buildConfig('coaching').terms.parent, 'Course');
assert.equal(buildConfig('language').terms.parent, 'Level');
assert.notDeepEqual(dashboardMetrics(buildConfig('school')), dashboardMetrics(buildConfig('coaching')));
assert.ok(dashboardWidgets(buildConfig('coaching')).includes('todaysClasses'));
assert.ok(!dashboardWidgets(buildConfig('school')).includes('todaysClasses') || buildConfig('school').modules.timetable);

// dependency handling
let m = buildConfig('school').modules;
m = setModule(m, 'academics', false); assert.equal(m.academics, true, 'core cannot be switched off');
m = setModule(m, 'fees', false); assert.equal(m.fees, false);
const c2 = buildConfig('custom'); assert.equal(c2.modules.exams, false);
const m2 = setModule(c2.modules, 'exams', true); assert.equal(m2.exams, true); assert.equal(m2.academics, true);
// disabling a required module disables dependents (only via non-core path: nothing requires a non-core in registry, so emulate)
assert.deepEqual(visibleTabs({ ...c2, modules: { ...c2.modules, attendance: false, fees: false, finance: false } }), { attendance: false, finance: false });

// widgets & metrics hide when their module is off
const noFees = { ...buildConfig('school'), modules: setModule(buildConfig('school').modules, 'fees', false) };
assert.ok(!dashboardWidgets(noFees).includes('feeOverview'));
assert.ok(!dashboardMetrics(noFees, 6).includes('dues'));
assert.ok(!quickActions(noFees).some((a) => a.id === 'collectFee'));

// switching template keeps identity and custom fields
let cfg = buildConfig('school', { name: 'Bright Future', setupDone: true, phone: '0300' });
cfg = addCustomField(cfg, 'Bus route', 'text');
cfg = addCustomField(cfg, 'Bus route', 'text');
assert.deepEqual(cfg.admissionFields.filter((f) => f.custom).map((f) => f.key), ['x_bus_route', 'x_bus_route_2']);
const sw = applyTemplate(cfg, 'coaching');
assert.equal(sw.name, 'Bright Future'); assert.equal(sw.setupDone, true); assert.equal(sw.terms.parent, 'Course'); assert.equal(sw.admissionFields.filter((f) => f.custom).length, 2);

// normalize survives garbage / partial data
assert.equal(normalizeConfig(null).templateId, 'custom');
const part = normalizeConfig({ templateId: 'school', name: 'X', modules: { exams: false, attendance: false, academics: false } });
assert.equal(part.modules.academics, true); assert.equal(part.modules.exams, false); assert.equal(part.terms.parent, 'Class');
const broken = normalizeConfig({ templateId: 'school', modules: { academics: true, exams: true, attendance: true } });
assert.equal(broken.modules.exams, true);
// locked field cannot be hidden by stored data
const hid = normalizeConfig({ templateId: 'school', admissionFields: [{ key: 'name', label: 'Full name', type: 'text', enabled: false, locked: true, core: true }] });
assert.equal(hid.admissionFields.find((f) => f.key === 'name')!.enabled, true);

// grading
const g = TEMPLATES.school.grading.scale;
assert.equal(gradeFor(95, g).grade, 'A+'); assert.equal(gradeFor(80, g).grade, 'A+'); assert.equal(gradeFor(79.9, g).grade, 'A'); assert.equal(gradeFor(0, g).grade, 'F'); assert.equal(gradeFor(34, g).grade, 'E');
console.log('config.test ok');
