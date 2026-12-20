// src/pick_best.js —— 最佳适应（Best Fit）选块
// 题目五 v1.0 冻结接口｜ES module、零依赖（Node 与浏览器页面共用）
//
// pickBest(state, size) -> { index, start, len } | null
//   - 最小够用：只在 len >= size 的空闲块中取 len 最小者；
//   - 同长取 start 最低：len 相同时取起始地址最小者；
//   - index 为该块在当前 state.free 中的下标；
//   - 纯读：不修改 state；无候选块时返回 null（由 engine.apply 转成 NO_FIT，状态不变）。
// 前提：size 为正整数（非正/非整数由 apply 先判 BAD_SIZE，不会进入本函数）；
//       state.free 按 start 升序（v1.0 冻结约定，本实现不依赖该顺序，仍显式比较 start）。
export function pickBest(state, size) {
  const free = state.free;
  let bestIndex = -1;
  let bestLen = Infinity;
  let bestStart = Infinity;

  for (let i = 0; i < free.length; i++) {
    const block = free[i];
    if (block.len < size) continue; // 先过滤：长度不足的块不进候选集
    if (
      block.len < bestLen ||
      (block.len === bestLen && block.start < bestStart)
    ) {
      bestIndex = i;
      bestLen = block.len;
      bestStart = block.start;
    }
  }

  if (bestIndex === -1) return null;
  return { index: bestIndex, start: bestStart, len: bestLen };
}
