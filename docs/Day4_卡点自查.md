# Day 4 卡点自查（崔清剑填 · 2026-12-21 23:50 复核）

> 对应 Day 4 任务单（12-20 白天）的 7 条卡点；核验工具：`tests/verify_traces.mjs`、`tests/verify_fail_state.mjs`。

| # | 卡点 | 判据 | 负责 | 状态 |
| --- | --- | --- | --- | --- |
| 1 | 主仓库 `src/` 五文件到位；两网址显示正式引擎 | 主仓库 `src/` 齐全；两网址 200 | 邓海锋 | ☑ 已到位（`main@d3f4aef`；两网址 2026-12-21 23:55 实测 200） |
| 2 | 六份轨迹 JSON 齐、同构、由正式引擎生成 | `node tests/verify_traces.mjs` 5/5 | 杨涵 | ☑ 通过（与 `src/engine.js` 逐格重算一致，见 `docs/Day4_轨迹校验记录.md`） |
| 3 | G1 比对：首分岔 = 7，根因（FF start 0 / BF start 400） | 孔晴比对表 + 轨迹 | 孔晴 | ☑ 已核（`docs/day4/compare_G1_孔晴.md`；第 7 步 FF maxFree 120 vs BF maxFree 200） |
| 4 | G2/G3 比对无差异；G2 step7 = 90/80；G3 合并 8/10/11 | 聂君羽结论 + 轨迹 | 聂君羽 | ☑ 已核（`tests/verify_traces.mjs` 第 4、5 项） |
| 5 | 三种合并前后块表落盘 | `docs/Day4_合并案例.md` + 截图 | 崔清剑 | ☑ 块表已落盘并与 G3 轨迹互核；☐ 页面截图 3 张待手动补（G3 第 8/10/11 步） |
| 6 | 页面四项：策略切换、单步/重置、0–639 布局、四项指标 | 页面代码 + 截图 | 邓海锋 | ☑ 已上线（`Day4_G1_step7_first/best.png`） |
| 7 | `metrics.result` 已修（G2 step7 = NO_FIT） | 修复版 engine + 轨迹 | 杨涵 | ☑ 已修并入库（`main@d3f4aef`；G2 step7 `result=NO_FIT`） |

## 已完成的组长动作

- [x] `tests/verify_traces.mjs`：六份轨迹 schema 同构 + 重算一致 + G1/G2/G3 关键结论（5/5）
- [x] 更新 `docs/Day4_合并案例.md`（与 G3 轨迹互核）
- [x] 写出本卡点表；Day4 验收结论见 `docs/Day4_验收记录.md`
- [x] 组长仓库同步主仓库快照：`src/`（check / engine / merge / pick_first / pick_best / export_trace）、`data/ops.json`、`data/min_case.json`、`trace/` 六份

## 仍需手动

- [ ] 浏览器无痕窗口打开两网址，确认状态行显示「引擎：src/engine.js」，点一次策略切换 / 单步 / 重置 / 看布局与四项指标
- [ ] 截 G3 第 8、10、11 步三张图（合并证据），交给邓海锋放进 `docs/`
- [ ] 把本仓库 `docs/`（Day3 验收、合并案例、模型说明 v1.0、Day4 轨迹校验、Day5 材料等）发邓海锋并入主仓库
