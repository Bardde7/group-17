# Day 4 任务分配（白天：联调与首轮对照 · 不开会）

- 日期：2026-12-20（周日）白天 11:10–18:30
- 发布：崔清剑（组长）｜11:10
- 截止：邓海锋接口（`src/` 并入主仓库、页面切正式引擎）**16:00**；全员交付 **18:30** 前交群；18:50 收口
- 范围说明：**本表只管白天到 18:30；今晚另发 Day 5（碎片失败案例）任务单，不提前混做**
- 依据：`docs/Day3_验收记录.md`——五模块联跑 58 步全过；待修：杨涵 `metrics.result`、主仓库无 `src/`、页面仍「临时兜底」

## 一、可直接复制的群消息（主消息）

> 【题目五 · Day4（12/20 白天）任务单 · 联调与首轮对照】
> Day3 验收：五模块联跑 G1/G2/G3 两策略 58 步、check 全 OK；G1 首分岔 **第 7 步**、G2 第 7 步 NO_FIT、G3 第 8/10/11 步 left/right/both。孔晴 pick_first ✅ 聂君羽 pick_best ✅（19/19 对拍一致）崔清剑 merge.js ✅（6/6）
> ⚠ 两处要处理：
> ① 杨涵：`metrics.result` 现在写成了 `check(state)`（返回 OK/OVERLAP…），v1.0 要求是**操作结果码**；G2 第 7 步失败但 `metrics.result=OK`，应改为 `NO_FIT`。
> ② 杨涵：你总结里「G1 第 4 步分岔」不成立——第 4 步只有一个空闲块没得选；实际首分岔是**第 7 步**（与 verify_report 一致），请在群里更正。
> ③ 邓海锋：主仓库还没有 `src/`，页面现在显示「临时兜底」。今天第一件事把五个文件并入主仓库并重新部署（Cloudflare 的 dist 也要带 `src/`）。
>
> 今日目标：**正式引擎上线 + 六份轨迹导出 + 两组逐格比对 + 三种合并证据 + 页面四项功能**。邓海锋的 `src/` 并入与页面切正式引擎 **16:00 前**；全员交付 **18:30 前**交群。
>
> ① **邓海锋**（先做，阻塞全组；**接口 16:00 前**）：把 `src/` 五文件（`merge.js` 用组长版，其余用各人交付版）推进主仓库；确认页面状态行显示「引擎：src/engine.js」；Cloudflare 重新部署带 `src/`，两网址 200。然后页面加：**策略切换 first/best、单步/重置、带地址 0–639 布局、四项指标（freeTotal/maxFree/freeBlocks/结果）**；截 G1 第 7 步两策略各一张。
> ② **杨涵**：修 `metrics.result`（`metrics(state, result='OK')`；apply 里传 `OK` / `r.reason` / `reason`）；导出六份轨迹 `trace/G1_first.json`…`G3_best.json`（schema 见任务表），全部从 `src/engine.js` 实跑生成；群里更正「第 7 步」。
> ③ **孔晴**：G1 逐格比对表（FF vs BF 每步 free+alloc），标首个差异步=7 并写清根因：step7 FF 取 `start=0` 的 200 块（分 80、余 120），BF 取 `start=400` 的 100 块（分 80、余 20）；核你的 pick_first 与 trace 一致。交 `docs/compare_G1_孔晴.md`。
> ④ **聂君羽**：G2、G3 逐格比对：确认无差异；标 G2 step7 两策略同 NO_FIT（freeTotal 90/maxFree 80）；G3 合并步 8/10/11；复核 G1 step7 的 BF 选块是否等于你 pick_best 的输出。交 `docs/compare_G2G3_聂君羽.md`。
> ⑤ **崔清剑**：三种合并释放前后块表（已起稿 `docs/Day4_合并案例.md`，下午与页面截图互核）；校验六份轨迹 schema 同构；收口；负责把 `docs/` 给邓海锋并入主仓库。

## 二、分人任务卡

| 成员 | 今日任务（白天） | 交付物 | 截止 |
| --- | --- | --- | --- |
| 邓海锋 | 主仓库并入 `src/` 五文件 → 页面切正式引擎 → Cloudflare 带 `src/` 重部署；页面加策略切换、单步/重置、0–639 布局、四项指标 | 主仓库 `src/`、两网址、G1 step7 截图 2 张 | **16:00（接口：合 src + 正式引擎）**；18:30 全部 |
| 杨涵 | 修 `metrics.result`；导出六份轨迹 JSON；更正第 7 步 | `metrics` 修复、`trace/*.json` 6 份、更正消息 | 18:30 |
| 孔晴 | G1 逐格比对表 + 根因 | `docs/compare_G1_孔晴.md` | 18:30 |
| 聂君羽 | G2/G3 逐格比对 + 复核 BF step7 选块 | `docs/compare_G2G3_聂君羽.md` | 18:30 |
| 崔清剑 | 合并案例前后块表；轨迹 schema 校验；收口；Day 5 任务单今晚另发 | `docs/Day4_合并案例.md`、卡点、收口 | 18:50 |
| 全员 | 18:30 前回「已交 + 一句结论」 | 群消息 | 18:30 |

## 三、六份轨迹 JSON（唯一格式，杨涵导出；组长 18:30 校验）

- 命名：`trace/G1_first.json`、`trace/G1_best.json`、`trace/G2_first.json`、`trace/G2_best.json`、`trace/G3_first.json`、`trace/G3_best.json`
- 顶层字段：`{ groupId, strategy, total, initial, steps }`
- `steps[i]` 字段固定为：`i, op, ok, reason, free, alloc, metrics`
- `metrics` 含：`freeTotal, maxFree, freeBlocks, result`
- `op` 原样保留：`{type:"alloc", id, size}` 或 `{type:"free", id}`
- `result` 取操作结果码（失败步为 `NO_FIT` 等，不再放 check 的码）

## 四、计划时间（白天）

| 时间 | 事项 |
| --- | --- |
| 11:10–11:20 | 发主消息与任务表 |
| 11:20–16:00 | 邓海锋并 `src/` + 页面切正式引擎 + 重部署（**16:00 接口**）；杨涵修 metrics + 导出轨迹；孔晴/聂君羽写比对表；崔清剑核合并案例 |
| 16:00–16:15 | 主仓库 `src/` 到位 → 页面显示正式引擎（崔清剑两网址各看一次） |
| 16:15–17:30 | 邓海锋页面四项功能 + 截图；其余人交叉检查 |
| 17:30–18:30 | 六份轨迹 schema 校验（组长）；全员 18:30 收齐，缺件私聊 |
| 18:30–18:50 | 卡点自查 + commit + 群里收口 |

## 五、Day 4 卡点（18:30）

1. 主仓库 `src/` 五文件到位；两网址均显示「引擎：src/engine.js」（非兜底）
2. 六份轨迹 JSON 齐、命名与字段同构、由正式引擎生成
3. G1 逐格比对表：首分岔 = 7 且根因写清（FF start 0 / BF start 400）
4. G2/G3 比对：无差异结论 + G2 step7 数据（90/80）+ G3 step8/10/11 合并
5. 三种合并释放前后块表落盘（`docs/Day4_合并案例.md` + 页面截图）
6. 页面四项：策略切换、单步/重置、带地址 0–639 布局、四项指标
7. `metrics.result` 已修（G2 step7 应为 NO_FIT）

## 六、Day 4 收口消息（18:50 发，模板）

> 【Day4 白天收口】题目五
> 正式引擎：主仓库 `src/` 五文件 ✅；页面「引擎：src/engine.js」✅；两网址 200 ✅
> 轨迹：G1/G2/G3 × FF/BF 六份 ✅（字段同构）　比对：G1 首分岔 7（FF start0 / BF start400）✅　G2/G3 无差异 ✅
> 合并：G3 step8 仅左 / step10 仅右 / step11 两侧，前后块表已落盘 ✅
> 页面：策略切换 / 单步重置 / 0–639 布局 / 四项指标 ✅
> metrics.result：G2 step7 = NO_FIT ✅　杨涵更正「第 7 步」✅
> 今晚 Day 5（碎片失败案例）另发任务单，19:30 发。
