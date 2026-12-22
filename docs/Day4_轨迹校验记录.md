# Day 4 组长核验 A：六份轨迹 schema 与重算记录（崔清剑 · 2026-12-21 夜）

- 运行：在 `题目五-Day1_崔清剑/` 根目录执行 `node tests/verify_traces.mjs`
- 数据来源：主仓库 `main@d3f4aef` 的 `data/ops.json`、`src/engine.js`、`trace/G{1,2,3}_{first,best}.json`（已同步到本仓库 `src/`、`data/`、`trace/`）
- 结果：**5/5 通过**，轨迹与引擎逐格重算完全一致（不是手填）

```
✅ 六份轨迹顶层 / 步骤 / metrics 键完全同构
✅ 六份轨迹与 src/engine.js 重算逐格一致
✅ G1 首个分岔步 = 7（前面逐步相同）
✅ G2 两策略 9 步全同；第 7 步 NO_FIT / freeTotal 90 / maxFree 80 / result NO_FIT
✅ G3 两策略 11 步全同；三种合并：8 仅左 / 10 仅右 / 11 两侧

结果：通过 5 项，失败 0 项
```

## 校验口径（脚本做了四件事）

1. **schema 同构**：6 份轨迹顶层键固定为 `groupId, initial, steps, strategy, total`；每步键固定为 `i, op, ok, reason, free, alloc, metrics`；`metrics` 键固定为 `freeTotal, maxFree, freeBlocks, result`。
2. **逐格重算**：用 `src/engine.js` 从 `initialState()` 重跑每组 × 每策略，断言每步 `ok / reason / free / alloc / metrics` 与轨迹完全一致，且每步 `check(state) = OK`。
3. **关键结论数值**：G1 前 6 步两策略逐步相同、第 7 步首次不同（FF `free=[{80,120},{400,100}]` maxFree 120；BF `free=[{0,200},{480,20}]` maxFree 200）；G2 两策略全同、第 7 步 `NO_FIT`（freeTotal 90 / maxFree 80 / result NO_FIT）；G3 两策略全同，合并步 8/10/11。
4. **G1 第 7 步的指标口径**：两策略 `freeTotal` 都是 220、`freeBlocks` 都是 2，但 `maxFree` 不同（120 对 200）——说明「只看总量或只比三项指标」会漏掉差异，布局仍须比 `free`。

## 与 Day4 任务卡对应

| Day4 任务卡要求 | 证据 |
| --- | --- |
| 六份轨迹齐、命名与字段同构、由正式引擎生成 | 本文件 + `tests/verify_traces.mjs` 输出 |
| G1 首分岔 = 7、根因 | 脚本第 3 项；孔晴 `docs/day4/compare_G1_孔晴.md` |
| G2/G3 无差异 + G2 数值 + G3 合并步 | 脚本第 4、5 项；`docs/Dav4_合并案例.md` |
| 轨迹字段同构、逐格可比 | 脚本第 1、2 项 |
