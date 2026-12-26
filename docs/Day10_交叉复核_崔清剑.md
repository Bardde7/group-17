# Day 10 交叉复核（崔清剑）

- 复核人：崔清剑（组长）
- 日期：2026-12-26
- 依据：主仓库 `main@e694725` 快照（本机解压实跑）
- 复核对象：孔晴 `src/pick_first.js`（首次适应选块与失败处理）；邓海锋页面「两策略并列对照」与 `trace/` 是否一致

## 一、核孔晴的首次适应选块与失败处理：未发现问题

方法：用主仓库 `src/engine.js`、`src/pick_first.js` 实跑，逐项对照她的 Day6 等长边界记录与 `docs/Day5_首次适应_碎片失败.md`。

| 项 | 我跑的输入 | 结果 | 判定 |
| --- | --- | --- | --- |
| 选块顺序 | G1 第 7 步（分配前状态 `free=[{0,200},{400,100}]`，申请 80） | `pickFirst` 返回 `{index:0,start:0,len:200}`；FF 取低地址大块（A5 `[0,80)`，余 `[80,200)`），与 `trace/G1_first.json` 第 7 步一致 | ✅ |
| 失败处理 | MIN 第 4 步（`free=[{0,300},{400,240}]`，申请 350） | `pickFirst` 返回 `null`；`apply` 返回 `NO_FIT`，freeTotal=540、maxFree=300、缺口 50；失败前后状态逐字段相同（比较结果 `unchanged=true`），check=OK | ✅ |
| 等长整块 | A1=640 | 成功，`free=[]`，A1 `[0,640)`，无 len=0 块 | ✅ |
| 等长尾块 | G1 第 4 步 A4=140 | 成功，`free=[]`，A4 `[500,640)`，无 len=0 块 | ✅ |
| 用尽后再申请 | A1=200 → A2=440 → A3=1 | A1、A2 成功且 `free=[]`；A3 返回 `NO_FIT`，状态不变 | ✅ |
| 不改入参 | 上述每次调用前后对比 state | `pick_first.js` 仅用 map/find，不写 state | ✅ |

结论句：**我核对了孔晴的 `pick_first.js` 首次适应选块与失败处理，未发现问题**；选块为「按 start 升序第一个够用块」，失败返回 `null` 且引擎状态不动，等长场景无 0 长空闲块。

## 二、核邓海锋页面「两策略并列对照」与轨迹一致：未发现问题

方法：查看主仓库 `index.html` 对照区块实现（`renderCompare` 等），并用同一 `src/engine.js` 对四序列两策略实跑，逐项对比页面取值与 `trace/`、`data/`。

- 页面第 263 行 `import { initialState, apply, metrics } from "./src/engine.js"`；`renderCompare` 用 `computeRun(group,"first")` 与 `computeRun(group,"best")` 实时计算两策略状态，不读死数据；`firstDiff` 由逐步骤比较 state 得出，显示「首个不同步：第 N 步」；反例 C 来自 `fetch("data/case_c.json")`（第 683 行起）。
- 页面对照表数据来自 `apply` 结果，因此与 `trace/` 同源；我逐项核对关键步：

| 序列 / 步 | 首次适应（页面应显示） | 最佳适应（页面应显示） | 与 trace 一致 |
| --- | --- | --- | --- |
| G1 第 7 步 | maxFree 120；freeTotal 220；freeBlocks 2；free `[80,120)`、`[400,100)` | maxFree 200；freeTotal 220；freeBlocks 2；free `[0,200)`、`[480,20)` | ✅（`trace/G1_first/best.json`） |
| G2 第 7 步 | `NO_FIT`；90 / 80 / 2；缺口 10 | `NO_FIT`；90 / 80 / 2；缺口 10 | ✅（`trace/G2_first/best.json`） |
| MIN 第 4 步 | `NO_FIT`；540 / 300 / 2；缺口 50 | `NO_FIT`；540 / 300 / 2；缺口 50 | ✅（`data/min_case.json`） |
| 反例 C 第 9 步 | `OK`；20 / 10 / 2（A7 成功） | `NO_FIT`；90 / 60 / 2；缺口 10 | ✅（`data/case_c.json`、`trace` 之外以 verify_counterexample 6/6 佐证） |
| G3 第 11 步 | `OK`；500 / 500 / 1；free `[0,500)` | 同左 | ✅（`trace/G3_first/best.json`） |

结论句：**我核对了邓海锋页面的「两策略并列对照」与轨迹，未发现问题**；并列数据由主仓库引擎实时计算，与 `trace/` 同源，关键步数字一致；页面无硬编码旧数据。

## 三、待补/建议（已转给本人）

1. 页面并列对照的「本步结果」取自 `steps[step-1]` 的结果，失败步显示 `NO_FIT` 正确；建议截图一张 G2 第 7 步（双 `NO_FIT`）入 `docs/`，供报告引用（非必须，邓海锋自行决定）。
2. 页面部署版本为合并前 `e694725` 之后是否有页面改动需邓海锋说明；若仅文档改动无需重部署。

## 四、核验命令

```text
截取主仓库 main@e694725 快照后：
node tests/merge_selftest.mjs        通过 6 项
node tests/verify_traces.mjs         通过 5 项
node tests/verify_fail_state.mjs     通过 3 项
node tests/verify_hand_g3.mjs        通过 14 项
node tests/verify_counterexample.mjs 通过 6 项
node tests/verify_model_case.mjs     通过（M1 两策略同构）
```
