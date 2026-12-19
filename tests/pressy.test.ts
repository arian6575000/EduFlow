import assert from 'node:assert/strict';
import { splitPressyStyle } from '../src/lib/pressyStyle';

// A floating action button: position + offsets must sit on the outer Pressable so its touch area is real.
const fab = splitPressyStyle({ position: 'absolute', right: 18, bottom: 112, borderRadius: 28, shadowOpacity: 0.3, elevation: 8 });
assert.deepEqual(Object.keys(fab.outer).sort(), ['bottom', 'position', 'right']);
assert.deepEqual(Object.keys(fab.inner).sort(), ['borderRadius', 'elevation', 'shadowOpacity']);
// a stat tile inside a Row: flex + margins belong to the outer wrapper, look (padding, radius, colours) to the inner view
const tile = splitPressyStyle({ flex: 1, marginBottom: 10, padding: 12, borderRadius: 28, backgroundColor: '#fff' });
assert.deepEqual(Object.keys(tile.outer).sort(), ['flex', 'marginBottom']);
assert.equal(tile.inner.padding, 12); assert.equal(tile.inner.flex, undefined);
assert.deepEqual(splitPressyStyle({}), { outer: {}, inner: {} });
console.log('pressy.test ok');
