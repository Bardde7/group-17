# Day 3 卡点自查（崔清剑填 · 2026-12-20 补记）

> 对应 Day 3 任务单（12-18）：五模块落地、check 过反例、三组可跑、合并三种齐、页面按步列出。

| # | 卡点 | 判据 | 负责 | 状态 |
| --- | --- | --- | --- | --- |
| 1 | 五个文件齐，签名一致 | `pick_first.js`、`pick_best.js`、`merge.js`、`check.js`、`engine.js` | 全员 | ☑ 验收通过（还在各人手里，☐ 未进主仓库） |
| 2 | `check.js` 过 4 正例 + 3 反例 | C1 OVERLAP / C2 OUT_OF_RANGE / C3 OVERLAP | 杨涵 | ☑ 已改好并通过 |
| 3 | G1/G2/G3 两策略跑通，每步 check=OK | 6 条轨迹 58 步，0 个非 OK | 杨涵 / 崔清剑 | ☑ 联跑通过 |
| 4 | `release` G3 得 left/right/both；DUP_FREE 不改状态 | step8/10/11 + 重复释放 | 崔清剑 | ☑ 6/6 自测通过 |
| 5 | 两个 pick 单测断言通过 | 孔晴 3 条；聂君羽 14/14（含 A5.start=0） | 孔晴 / 聂君羽 | ☑ 通过；各自 19/19 对拍一致 |
| 6 | 页面按步列出、两网址 200 | 正式引擎实跑（非兜底） | 邓海锋 | ⚠ 页面按步表已上线且兜底引擎 29 步与 verify_ops 一致；主仓库无 `src/`，页面显示「临时兜底」→ Day 4 接入 |
| 7 | `metrics.result` 取操作结果码 | 失败步 result=reason | 杨涵 | ☐ Day 4 修（G2 第 7 步现为 OK） |

## 已做
- [x] 五份文件同目录联跑（`题目五-Day3_组员交付/验证/tests/integration.mjs`）
- [x] 归档 `docs/day3/`：check.js、engine.js、pick_first.js、pick_best.js、单测输出、邓海锋交付说明
- [x] 写 `docs/Day3_验收记录.md`、`docs/Day4_合并案例.md`
- [x] 发 Day 4 任务单（12-20 白天）
