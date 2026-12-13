import assert from 'node:assert/strict';
import { FEATURE_DEFAULTS, featureOn } from '../src/license/permissions';
import spec from '../src/license/permissions.json';
assert.equal(featureOn({}, 'fees.collect'), true);                          // not mentioned -> schema default
assert.equal(featureOn({ 'fees.collect': false }, 'fees.collect'), false);  // license says no
assert.equal(featureOn({ 'backup.export': true }, 'backup.export'), true);
assert.equal(featureOn(undefined, 'print.documents'), true);
assert.equal(featureOn({ 'exams.results': 'yes' }, 'exams.results'), true);  // non-boolean -> default
assert.equal(spec.project.code, 'eduflow');
assert.equal(Object.keys(FEATURE_DEFAULTS).length, 8);
console.log('permissions tests passed');
