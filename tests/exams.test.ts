import assert from 'node:assert/strict';
import { computeResults, validateMark, MarkCell } from '../src/services/exams';
import { TEMPLATES } from '../src/config/templates';

assert.deepEqual(validateMark('', 100), { ok: true, value: null });
assert.deepEqual(validateMark(' 45.5 ', 100), { ok: true, value: 45.5 });
assert.equal(validateMark('101', 100).ok, false);
assert.equal(validateMark('-1', 100).ok, false);
assert.equal(validateMark('abc', 100).ok, false);

const subjects = [{ id: 1, name: 'Math', max_marks: 100, pass_marks: 40 }, { id: 2, name: 'English', max_marks: 50, pass_marks: 20 }];
const m = new Map<string, MarkCell>([
  ['10:1', { obtained: 90, absent: false }], ['10:2', { obtained: 45, absent: false }],   // 135/150 = 90%
  ['11:1', { obtained: 35, absent: false }], ['11:2', { obtained: 50, absent: false }],   // fails Math, 85/150 = 56.67%
  ['12:1', { obtained: 90, absent: false }], ['12:2', { obtained: 45, absent: false }],   // ties with 10
  ['13:1', { obtained: 70, absent: false }],                                              // incomplete
  ['14:1', { obtained: null, absent: true }], ['14:2', { obtained: 40, absent: false }],  // absent in Math
]);
const school = TEMPLATES.school.grading;
const r = computeResults(subjects, [10, 11, 12, 13, 14], m, school);
const by = (id: number) => r.find((x) => x.studentId === id)!;
assert.equal(by(10).percent, 90); assert.equal(by(10).grade, 'A+'); assert.equal(by(10).passed, true);
assert.equal(by(10).position, 1); assert.equal(by(12).position, 1, 'tie shares the position');
assert.equal(by(11).passed, false); assert.deepEqual(by(11).failedSubjects, ['Math']); assert.equal(by(11).grade, 'F');
assert.equal(by(11).position, 3, 'competition ranking: 1,1,3');
assert.equal(by(13).complete, false); assert.equal(by(13).position, null); assert.equal(by(13).passed, false);
assert.equal(by(14).subjects[0].absent, true); assert.equal(by(14).failedSubjects[0], 'Math');
// without fail-on-subject the same student passes on percentage
const lenient = computeResults(subjects, [11], m, { ...school, failOnSubject: false });
assert.equal(lenient[0].passed, true);
// no marks at all
const none = computeResults(subjects, [99], new Map(), school)[0];
assert.equal(none.grade, '—'); assert.equal(none.complete, false);
console.log('exams.test ok');
