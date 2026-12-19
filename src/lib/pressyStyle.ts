// Style keys that decide where a pressable sits in its parent. They must live on the OUTER Pressable, otherwise an absolutely
// positioned button (FAB) has a zero-size touch area and a `flex: 1` card collapses to its content.
export const OUTER_KEYS = new Set(['position', 'top', 'left', 'right', 'bottom', 'start', 'end', 'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf', 'zIndex', 'width', 'minWidth', 'maxWidth',
  'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical', 'marginStart', 'marginEnd']);

export function splitPressyStyle(flat: Record<string, any>): { outer: Record<string, any>; inner: Record<string, any> } {
  const outer: Record<string, any> = {}; const inner: Record<string, any> = {};
  for (const k of Object.keys(flat || {})) (OUTER_KEYS.has(k) ? outer : inner)[k] = flat[k];
  return { outer, inner };
}
