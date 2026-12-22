# Day 5 四人交付核对记录（组长崔清剑 · 2026-12-22 13:50 更新）

- 核对依据：主仓库 `main@d3f4aef`（含修复版 engine、trace、Day5 文档）；本仓库 `tests/verify_fail_state.mjs`（3/3）、`tests/verify_traces.mjs`（5/5）、`tests/merge_selftest.mjs`（6/6）
- 结论：**孔晴 ✅　聂君羽 ✅（须补 MIN 复跑）　邓海锋 ✅　杨涵 ✅（数值与证明成立；文档待入库 + 记号要改）**
- 组长裁决（回应邓海锋第 48–58 行的冲突）：**主案例统一用杨涵 MIN 序列（= `data/min_case.json`，缺口 50），孔晴文档已与之一致；聂君羽的 100/200/400 序列（缺口 60）保留为“另一条 4 步最小序列”，不算错，但报告主案例只能用 MIN**，并要求他在 Day6 补一小节用 MIN 序列复跑最佳适应。

| 成员 | 交付 | 判定 | 核对结果（12-22 复查） |
| --- | --- | --- | --- |
| 杨涵 | MIN 序列 + 逐步表 + 「3 步不可能」证明 + `data/min_case.json` | ✅（文档待入库） | 与 `tests/verify_fail_state.mjs` 完全一致：A1=300→A2=100→free A1→A3=350，第 4 步 `NO_FIT`；freeTotal 540 / maxFree 300 / 缺口 **50**；失败不动状态、check=OK；两策略第 4 步同样失败。证明三段成立。**要改**：表中 `[300,340)`、`[400,240)`、`[0,300)+[400,240)` 把 start 与 len 写成了括号对，与全组约定「`[start, start+len)` 地址区间」冲突；应写成 `{start:300,len:340}` 或地址区间 `[300,640)`。**仍缺** 主仓库 `docs/Day5_最小碎片序列.md` |
| 孔晴 | `docs/Day5_首次适应_碎片失败.md` | ✅（一处引用要改） | MIN 4 步表（free 用地址区间，正确）、G2 第 7 步/缺口 10 全部与实跑一致。**要改**：文中「主仓库提交 37151a2 的 engine，metrics.result 仍记录状态检查结果」是旧提交，现 `d3f4aef` 已修；报告统一写 `d3f4aef`，并把 metrics.result=NO_FIT 补一句 |
| 聂君羽 | `docs/Day5_最佳适应_碎片失败.md` | ✅（须补 MIN 复跑） | 他的 100/200/400 序列：第 4 步 `NO_FIT`、440 / 340 / 缺口 60、两策略 4/4 同构、失败前后相同、check=OK；`verify_fail_state.mjs` 第 3 例就验它，数值正确。**缺**：没有用小组 MIN 序列（300/100/350）跑最佳适应；按裁决在 Day6 补一小节（预期：第 4 步 NO_FIT、540/300/缺口 50、与孔晴一致、4/4 同构） |
| 邓海锋 | `data/min_case.json`、页面预置与缺口列、截图、主仓库部署 | ✅ | 主仓库有 `min_case.json`（= MIN），`ops.json` 的 G1–G3 未动（符合）；页面有「缺口」列与 MIN 组；`Day5_MIN_step4.png`、`Day5_G2_step7.png` 入库；zip 的 `index.html` 与主仓库 `d3f4aef` **md5 完全相同**（`ef991c11…`）；两网址 200（12-22 实测）。他的冲突上报已由上方裁决答复；他对 engine/export_trace 的“按验收记录补一份”与杨涵版功能等价（六份轨迹 58 步校验一致），**不必替换**，署名说明放 README 即可 |

## 组长实跑数据（12-22 复跑，全过）

```
node tests/verify_traces.mjs   → 通过 5 项，失败 0 项
node tests/verify_fail_state.mjs → 通过 3 项，失败 0 项
node tests/merge_selftest.mjs  → 通过 6 项，失败 0 项
```

| 案例 | 失败步 | 请求 | freeTotal | maxFree | 缺口 | 失败前后 | check |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G2（FF=BF） | 7（A6=90） | 90 | 90 | 80 | 10 | 逐字段相同 | OK |
| MIN（FF=BF） | 4（A3=350） | 350 | 540 | 300 | 50 | 逐字段相同 | OK |
| 聂君羽序列（FF=BF） | 4（A3=400） | 400 | 440 | 340 | 60 | 逐字段相同 | OK |

## 仍须并入主仓库的 docs（交邓海锋，Day6 上午办）

`模型说明.md`（v1.0 含 §9）、`Day3_验收记录.md`、`Day4_合并案例.md`、`Day4_轨迹校验记录.md`、`Day4_卡点自查.md`、`Day5_失败不动状态.md`、`Day5_核对记录.md`、`Day5_卡点自查.md`、`Day6_任务分配.md`，以及杨涵 `Day5_最小碎片序列.md`（记号修正后）。
