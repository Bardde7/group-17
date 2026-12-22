# Day 3 交付验收记录（组长崔清剑 · 2026-12-20）

- 验收对象：Day 3 交付——孔晴 `pick_first.js`；杨涵 `check.js`＋`engine.js`；聂君羽 `pick_best.js`＋单测输出；邓海锋 Day3 交付包；组长 `merge.js`
- 验收方式：把五份文件放进同一联跑目录，用 Node v22 跑 `data/ops.json` 三组 × 两策略（6 条轨迹、58 步），逐格核对；另跑 check 的 4 正例 + 3 反例
- 结论：**五个模块可互相调用、全流程跑通；杨涵 1 处返回口径要修（`metrics.result`）、1 处口头结论报错（第 4 步→应为第 7 步）；邓海锋页面待接正式引擎；其余通过**

| 成员 | 交付 | 判定 | 要点 |
| --- | --- | --- | --- |
| 孔晴 | `src/pick_first.js` | ✅ 通过 | 首块够用即取、返回 `state.free` 下标；6 步单测 3 条断言 PASS；19/19 与 verify_ops 对拍一致 |
| 聂君羽 | `src/pick_best.js` | ✅ 通过 | 最小够用、同长取 start 最小；14/14 单测通过（含乱序数组、同长平局、整块等长）；19/19 对拍一致 |
| 杨涵 | `src/check.js`＋`src/engine.js` | ⚠ 基本通过，1 处要改 | check 已补全：C1→OVERLAP、C2→OUT_OF_RANGE、C3→OVERLAP，正常→OK；engine 联跑 58 步全 OK；**`metrics.result` 口径错**（详见 §1） |
| 邓海锋 | 页面按步列表、部署 | ⚠ 页面通过，接入待办 | 29 步首次适应与 verify_ops 全一致；主仓库仍无 `src/`，页面目前显示「临时兜底」；Cloudflare 的 dist 也要补 `src/` |
| 崔清剑 | `src/merge.js` | ✅ 通过 | 6/6 自测通过；不原地改入参；G3 上 left/right/both 各一次；DUP_FREE 状态不变 |

## 1. 杨涵 `engine.js` 要改的一处：`metrics.result`

v1.0 §5 规定 `metrics.result` 取**操作结果**五码（`OK / NO_FIT / BAD_SIZE / DUP_ID / DUP_FREE`），但当前实现写成 `result: check(state)`（返回 `OK / OVERLAP / …`）。联跑实测 **G2 第 7 步**：

```
ok=false  reason=NO_FIT  但 metrics.result="OK"   ← 应为 "NO_FIT"
```

修法（最小改动）：

```js
export function metrics(state, result = 'OK') {
  return { freeTotal: ..., maxFree: ..., freeBlocks: ..., result };
}
// apply 内：
//   alloc 成功 → metrics(ns, 'OK')；free → metrics(r.state, r.reason)
//   fail(state, reason) → metrics(state, reason)
```

## 2. 杨涵需更正的结论

他在 Day3 总结写「G1 双策略前 7 步：首个分岔在第 4 步（best 在第 4 步选了更小的块…）」——**不成立**。G1 第 4 步 A4=140 时全内存只剩 `[500,140)` 一个空闲块，两策略没得选。联跑与邓海锋 Day2 `verify_report` 一致：**首个分岔在第 7 步**（FF 取 `[0,200)` 的 `start=0`；BF 取 `[400,100)` 的 `start=400`）。请他在群里更正，报告一律写第 7 步。

## 3. 联跑实测结果（58 步，0 个非 OK 的 check）

| 组 | 步数 | FF 失败步 | BF 失败步 | 首个差异步 |
| --- | --- | --- | --- | --- |
| G1 常规对照 | 9 | 无 | 无 | **7**（FF free `[{80,120},{400,100}]`；BF free `[{0,200},{480,20}]`） |
| G2 碎片致失败 | 9 | 7:NO_FIT | 7:NO_FIT | 无 |
| G3 三种合并 | 11 | 无 | 无 | 无 |

三种合并（G3）：step8 释 A2 `[100,200)`→仅左（`[0,100)`→`[0,200)`）；step10 释 A4 `[300,400)`→仅右（`[400,500)`→`[300,500)`）；step11 释 A3 `[200,300)`→两侧（`[0,500)`）。详见 `docs/Day4_合并案例.md`。

## 4. 待办清单（转到 Day 4）

- [ ] 邓海锋：五份 `src/` 文件进主仓库 + 页面切到正式引擎 + Cloudflare 带 `src/` 重部署
- [ ] 杨涵：修 `metrics.result`；导出六份轨迹 JSON；更正「第 4 步」说法
- [ ] 六份轨迹字段同构校验（组长）
- [ ] G1 比对表（孔晴）、G2/G3 比对表（聂君羽）
- [ ] 页面四项：策略切换、单步/重置、0–639 布局、四项指标
