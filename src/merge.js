// src/merge.js —— 释放与相邻空闲块合并（按 v1.0 冻结接口实现）
// release(state, id) -> { ok, reason, state, mergeType }
// mergeType: none | left | right | both；不原地修改入参 state。

export function release(state, id) {
  if (!state.alloc[id]) {
    return { ok: false, reason: 'DUP_FREE', state, mergeType: 'none' };
  }

  const freed = state.alloc[id];
  const alloc = { ...state.alloc };
  delete alloc[id];

  const free = state.free.map((block) => ({ ...block }));
  const left = free.find((block) => block.start + block.len === freed.start);
  const right = free.find((block) => block.start === freed.start + freed.len);

  let start = freed.start;
  let len = freed.len;

  if (left) {
    start = left.start;
    len += left.len;
  }
  if (right) {
    len += right.len;
  }

  const remaining = free.filter((block) => block !== left && block !== right);
  remaining.push({ start, len });
  remaining.sort((a, b) => a.start - b.start);

  const mergeType = left && right ? 'both' : left ? 'left' : right ? 'right' : 'none';
  return {
    ok: true,
    reason: 'OK',
    state: { ...state, free: remaining, alloc },
    mergeType
  };
}
