export function pickFirst(state, size) {
  for (const [index, { start, len }] of state.free.entries()) {
    if (len >= size) {
      return { index, start, len };
    }
  }

  return null;
}
