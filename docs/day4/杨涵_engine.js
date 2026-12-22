// src/engine.js —— 主循环引擎（v1.0 冻结接口；不原地改入参）
// Day4 修复：metrics 带 result 参数，存操作结果码而非 check 码
import { check } from './check.js';
import { pickFirst } from './pick_first.js';
import { pickBest } from './pick_best.js';
import { release } from './merge.js';

export function initialState() {
  return { total: 640, free: [{ start: 0, len: 640 }], alloc: {}, used: [] };
}

// result：本步操作结果码（OK / NO_FIT / BAD_SIZE / DUP_ID / DUP_FREE）
export function metrics(state, result = 'OK') {
  return {
    freeTotal: state.free.reduce((t, f) => t + f.len, 0),
    maxFree: state.free.reduce((m, f) => Math.max(m, f.len), 0),
    freeBlocks: state.free.length,
    result
  };
}

export function apply(state, op, strategy) {
  if (op.type === 'free') {
    const r = release(state, op.id);          // merge.js: {ok, reason, state, mergeType}
    const c = check(r.state);
    if (r.ok && c !== 'OK') console.error('free 步 check 未过:', c);
    return { ok: r.ok, reason: r.reason, state: r.state, metrics: metrics(r.state, r.reason), check: c };
  }
  if (!Number.isInteger(op.size) || op.size <= 0)
    return fail(state, 'BAD_SIZE');
  if (state.used.includes(op.id))
    return fail(state, 'DUP_ID');
  const pick = strategy === 'best' ? pickBest : pickFirst;
  const hit = pick(state, op.size);
  if (!hit) return fail(state, 'NO_FIT');
  const ns = {
    total: state.total,
    free: state.free.filter((_, i) => i !== hit.index),
    alloc: { ...state.alloc, [op.id]: { start: hit.start, len: op.size } },
    used: [...state.used, op.id]
  };
  const rest = hit.len - op.size;             // 剩余切尾块
  if (rest > 0) {
    ns.free.push({ start: hit.start + op.size, len: rest });
    ns.free.sort((a, b) => a.start - b.start);
  }
  const c = check(ns);                        // 每步 apply 之后必调，含失败步
  if (c !== 'OK') console.error('步 check 未过:', c);
  return { ok: true, reason: 'OK', state: ns, metrics: metrics(ns, 'OK'), check: c };
}

function fail(state, reason) {
  return { ok: false, reason, state: state, metrics: metrics(state, reason), check: check(state) };
}
