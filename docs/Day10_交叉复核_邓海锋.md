# Day 10 交叉复核记录（邓海锋）

- 复核人：邓海锋（角色五）
- 日期：2026-12-26
- 依据：主仓库 `main@e694725` 快照；本机解压后复跑
- 复核对象：① `data/ops.json` 与 Day2 原版 `docs/day2/邓海锋_ops.json` 是否逐字段一致；② `hand/人工推演表_崔清剑.md` 与 `trace/G3_first.json` 是否逐格对应

## 一、核 `data/ops.json` 未被改动

- **核对对象**：主仓库 `data/ops.json` 与 Day2 原版 `docs/day2/邓海锋_ops.json`，核对 G1/G2/G3 三组输入的逐字段一致性。
- **核对方法**：对两个文件计算 SHA-256；并用 Python 读取两个 JSON，比较顶层数组、每组 id/ops、逐步 op 的字段与顺序。
- **数字证据**：
  - 当前 `data/ops.json` SHA-256：`2D4072272C21161732465138C21DAF0A494B58A220A171BED08E7DA288692DC4`
  - Day2 原版 SHA-256：`2D4072272C21161732465138C21DAF0A494B58A220A171BED08E7DA288692DC4`
  - 两个文件字节与 JSON 内容完全一致；G1 9 步、G2 9 步、G3 11 步，共 29 步，组号与操作序列未改动。
- **结论句**：**我核对了 `data/ops.json` 与 Day2 原版的逐字段一致性，未发现任何改动。**

## 二、核手推表与 G3 轨迹

- **核对对象**：`hand/人工推演表_崔清剑.md` 与 `trace/G3_first.json`，核对 G3 的 11 步 free/alloc/指标/合并类型。
- **核对方法**：在仓库根目录执行 `node tests/verify_hand_g3.mjs`；另用 Node 重读 `trace/G3_first.json` 与 `trace/G3_best.json` 检查 11 步释放合并类型。
- **数字证据**：
  - `node tests/verify_hand_g3.mjs`：**14/14 通过**（G3 11 步逐格一致；第 8 步 `left`、第 10 步 `right`、第 11 步 `both`；第 7、9 步 `none`；两策略 steps 逐字相同）。
  - G3 手推表 11 步，释放步 5 个；第 8 步释放后 free 为 `[0,200)`，第 10 步为 `[0,200),[300,500)`，第 11 步为 `[0,500)`。
- **结论句**：**我核对了崔清剑的手推表与 `trace/G3_first.json` 的逐格对应，14/14 通过，未发现问题。**

## 三、发现与修复

**未发现问题（0 项）**，无需修复或复测；无跨日未关闭项。

## 四、证据路径

- `data/ops.json`、`docs/day2/邓海锋_ops.json`
- `hand/人工推演表_崔清剑.md`
- `trace/G3_first.json`、`trace/G3_best.json`
- `tests/verify_hand_g3.mjs`（实跑 14/14）
- 本记录：`docs/Day10_交叉复核_邓海锋.md`
- 复核基线 commit：`main@e694725`；本次 Day10 并入后的最新 commit 见主仓库最新记录。
