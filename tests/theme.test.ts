import assert from 'node:assert/strict';
import { avatarColor, contrast, CONTRAST_PAIRS, semantic } from '../src/lib/palette';

for (const [fg, bg] of CONTRAST_PAIRS) {
  const r = contrast(semantic[fg], semantic[bg]);
  assert.ok(r >= 4.5, `${fg} on ${bg} is ${r.toFixed(2)}:1 (needs 4.5)`);
}
assert.equal(avatarColor('Ali'), avatarColor('Ali'));
assert.ok(contrast('#000000', '#FFFFFF') > 20);
console.log('theme.test ok');
