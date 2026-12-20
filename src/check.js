// src/check.js —— 三条不变量检查（v1.0 §4，含 alloc/free 交叉校验）
// 返回码：OVERLAP / OUT_OF_RANGE / NOT_CONSERVED / UNMERGED / OK
export function check(state) {
  const { total, free, alloc } = state;
  // 全部块（alloc + free）按 start 升序
  const all = [
    ...Object.values(alloc).map(a => ({ start: a.start, len: a.len })),
    ...free.map(f => ({ start: f.start, len: f.len }))
  ].sort((a, b) => a.start - b.start);

  // 不变量 1：所有块两两不相交（前块终点 > 后块起点即交叠）
  for (let i = 1; i < all.length; i++) {
    if (all[i - 1].start + all[i - 1].len > all[i].start) return 'OVERLAP';
  }
  // 不变量 2：所有块落在 [0, total) 内
  for (const b of all) {
    if (b.start < 0 || b.start + b.len > total) return 'OUT_OF_RANGE';
  }
  // 不变量 3：空闲块之间首尾不得相接（相接即漏合并）
  const fs = [...free].sort((a, b) => a.start - b.start);
  for (let i = 1; i < fs.length; i++) {
    if (fs[i - 1].start + fs[i - 1].len === fs[i].start) return 'UNMERGED';
  }
  // 不变量 4：总量守恒
  if (all.reduce((t, b) => t + b.len, 0) !== total) return 'NOT_CONSERVED';
  return 'OK';
}