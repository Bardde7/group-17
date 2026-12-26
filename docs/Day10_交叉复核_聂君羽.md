# 题目五 Day 10｜交叉复核记录（聂君羽查杨涵 check.js）

- 复核人：聂君羽（角色三·最佳适应）
- 被复核人：杨涵（角色一·模型/check）
- 日期：2026-12-26
- 复核对象：`src/check.js` 的 `check(state)`（v1.0 §4 三条不变量 + alloc/free 交叉校验）
- 复核环境：Node v22.22.2；主仓库 `main@e694725` 的 Day9 交互交付快照（`e69472532beeb70f44aaf258709e18bb5fe29d19`）
- 复核脚本：`tests/verify_check_review.mjs`
- 运行命令：`node tests/verify_check_review.mjs`，断言通过，退出码 0

## 1. 核对对象

杨涵的 `src/check.js`（27 行）中的 `check(state)`。复核范围按 Day 10 任务表：① G1/G2/G3 六份轨迹全部 58 步（含失败步）每次执行后的 check 结果；② MIN、反例 C、模型序列 M1 的全部状态；③ 四类负例（alloc 与 free 重叠、free 越界、相邻空闲未合并、总量不守恒）能否被抓出。

同时逐行看了 `src/check.js` 第 5–25 行：全部块（alloc + free）按 `start` 升序合并后依次检查 `OVERLAP`（第 12–14 行）、`OUT_OF_RANGE`（第 16–18 行）、空闲块相接 `UNMERGED`（第 20–23 行）、总长 `NOT_CONSERVED`（第 25 行），最后返回 `OK`；比较用的是半开区间终点的严格 `>` 和相接的 `===`，与 v1.0 口径一致。

## 2. 核对方法

- 从六份 `trace/G{1,2,3}_{first,best}.json` 每步保存的 `free`、`alloc` 重建状态，逐步骤直接调用 `check(state)`，共 58 次（G1 9×2=18，G2 9×2=18，G3 11×2=22）。
- 用 `src/engine.js` 重放 `data/ops.json` 三组 × 两策略共 58 步，逐步断言 `r.check === 'OK'` 且独立调用 `check(r.state) === 'OK'`，并记录失败步。
- 对 `data/min_case.json`（4 步）、`data/case_c.json`（9 步）、`data/model_case_1.json`（7 步）两策略重放，共 8+18+14=40 个状态，逐状态断言 `check(state)==='OK'`。
- 构造 4 个负例状态，断言返回码分别为 `OVERLAP`、`OUT_OF_RANGE`、`UNMERGED`、`NOT_CONSERVED`，并用深拷贝比较调用前后状态，确认 `check` 不改写入参。

## 3. 数字证据

| 复核项 | 覆盖量 | 实跑数字 | 结论 |
| --- | --- | --- | --- |
| G1/G2/G3 六份轨迹直接 check | 58 步 | **58/58 返回 OK** | 通过 |
| 引擎重放 58 步后 check | 58 步 | **58/58 返回 OK**，`r.check` 全部 `OK` | 通过 |
| 轨迹中的失败步 | 2 步 | `G2_first` 第 7 步 `NO_FIT`、`G2_best` 第 7 步 `NO_FIT`，两步 check 均为 `OK` | 通过 |
| MIN 双策略 | 8 个状态 | **8/8 OK**；第 4 步双方 `NO_FIT`，check 仍为 `OK` | 通过 |
| 反例 C 双策略 | 18 个状态 | **18/18 OK**；`C_best` 第 9 步 `NO_FIT`，check 仍为 `OK` | 通过 |
| 模型序列 M1 双策略 | 14 个状态 | **14/14 OK**；第 7 步双方 `NO_FIT`，check 仍为 `OK` | 通过 |
| 合法状态合计 | 58+40 个 | **98/98 返回 OK** | 通过 |
| N1 alloc 与 free 重叠 | 1 个负例 | `free=[0,100)`、`A1=[50,150)` → **`OVERLAP`**，入参未被修改 | 抓出 |
| N2 越界 | 1 个负例 | `free=[0,600)`、`A1=[600,700)`（终点 700 > 640）→ **`OUT_OF_RANGE`**，入参未被修改 | 抓出 |
| N3 相邻空闲未合并 | 1 个负例 | `free=[0,100)+[100,300)`、`A1=[300,640)`（总长 640 守恒，仅相接一处）→ **`UNMERGED`**，入参未被修改 | 抓出 |
| N4 总量不守恒 | 1 个负例 | `free=[0,100)`、`A1=[200,500)`（界内不重叠，合计 400 ≠ 640）→ **`NOT_CONSERVED`**，入参未被修改 | 抓出 |
| 正常状态对照 | 1 个状态 | 初态 `initialState()` → `OK` | 通过 |

## 4. 结论句

**我来核对了杨涵的 `src/check.js`（G1/G2/G3 六份轨迹 58 步 + MIN/反例 C/M1 40 个状态 + 四类负例），未发现问题：98 个合法状态全部返回 `OK`（含 `G2` 第 7 步、MIN 第 4 步、反例 C 第 9 步、M1 第 7 步等失败步），四类负例 4/4 返回预期错误码 `OVERLAP / OUT_OF_RANGE / UNMERGED / NOT_CONSERVED`，且 `check` 未改写入参。**

## 5. 发现问题与修复

**未发现问题（0 项）**，无需修复或复测；无跨日未关闭项。

## 6. 证据路径

- 被复核文件：`src/check.js`（第 3–27 行）
- 复核脚本：`tests/verify_check_review.mjs`（退出码 0）
- 轨迹：`trace/G1_first.json`、`trace/G1_best.json`、`trace/G2_first.json`、`trace/G2_best.json`、`trace/G3_first.json`、`trace/G3_best.json`
- 数据：`data/ops.json`、`data/min_case.json`、`data/case_c.json`、`data/model_case_1.json`
- 本记录：`docs/Day10_交叉复核_聂君羽.md`
- commit：`main@e694725`（`e69472532beeb70f44aaf258709e18bb5fe29d19`）

## 附：脚本实跑输出

```text
G1/G2/G3 六份轨迹：58 步直接 check → 58 OK；重放 58 步 → 58 OK
轨迹中的失败步：G2_first 第 7 步 NO_FIT；G2_best 第 7 步 NO_FIT
MIN/C/M1 两策略：40 个状态 → 40 OK
  MIN_first: 4 步，成功 3、失败 1
  MIN_best: 4 步，成功 3、失败 1
  C_first: 9 步，成功 9、失败 0
  C_best: 9 步，成功 8、失败 1
  M1_first: 7 步，成功 6、失败 1
  M1_best: 7 步，成功 6、失败 1
附加序列中的失败步：MIN_first 第 4 步 NO_FIT；MIN_best 第 4 步 NO_FIT；C_best 第 9 步 NO_FIT；M1_first 第 7 步 NO_FIT；M1_best 第 7 步 NO_FIT
  N1 alloc 与 free 重叠 → OVERLAP（期望 OVERLAP，入参未被修改）
  N2 越界（alloc 超出 640） → OUT_OF_RANGE（期望 OUT_OF_RANGE，入参未被修改）
  N3 相邻空闲块未合并（总长守恒，仅此一处） → UNMERGED（期望 UNMERGED，入参未被修改）
  N4 总量不守恒（块均在界内且不重叠） → NOT_CONSERVED（期望 NOT_CONSERVED，入参未被修改）
汇总：共检查 98 个合法状态（58+40），全部 OK；4/4 负例全部被抓出；断言通过，退出码 0
```
