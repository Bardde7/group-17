# Day 3 任务分配（三模块并行实现 · 不开会）

- 日期：2026-12-18（周五）
- 发布：崔清剑（组长）｜19:00
- 截止：全员 **22:00** 前交群（代码贴路径 + 一段实测输出）；22:20 收口
- 前置：Day 2 验收（`docs/Day2_验收记录.md`）——孔晴 / 聂君羽 / 邓海锋 通过；杨涵 check.js 漏 3 处，今天先补
- 目标：**五个文件齐、签名一致、同一主循环能跑通 G1/G2/G3 且每步不变量 OK**

## 一、可直接复制的群消息（主消息）

> 【题目五 · Day3（12/18）任务单 · 不开会】
> Day2 验收：孔晴 6 步手推 ✅　聂君羽 7 步同长样例 ✅　邓海锋 ops.json（G1 9步 / G2 9步 / G3 11步）✅ 两网址 200 ✅　初始假设 5/5 ✅
> ⚠ **杨涵 check.js 要补**：只查了 alloc 侧，漏了 alloc∩free、free 越界、free 互叠；我本机实跑了 3 个反例都返回 OK（反例见 `docs/Day2_验收记录.md` §1）。
> 关于聂君羽提的 type/op：已核，**不冲突，统一 `type`**；`op` 是轨迹里承载操作对象的字段名，不改代码。
>
> 今日**只做一件事：五个文件按同一签名落地，接进一个主循环**。目录 `src/`，ES module，零依赖：
> `src/pick_first.js` → `export function pickFirst(state, size)` 返回 `{index, start, len}` 或 `null`（孔晴）
> `src/pick_best.js` → `export function pickBest(state, size)` 同上（聂君羽）
> `src/merge.js` → `export function release(state, id)` 返回 `{ok, reason, state, mergeType}`（崔清剑）
> `src/check.js` → `export function check(state)` 返回 `OK / OVERLAP / OUT_OF_RANGE / NOT_CONSERVED / UNMERGED`（杨涵）
> `src/engine.js` → `initialState() / apply(state, op, strategy) / metrics(state)`（杨涵）
> 约定：**不原地改入参**（返回新 state）；`index` = 该块在 `free`（按 start 升序）中的下标；`strategy` 取 `'first' | 'best'`；`apply` 每步后调用 `check`，非 OK 立即报错。
>
> ① **杨涵**：补全 `check.js`（所有块两两不交 + 覆盖 [0,640)，过 4 正例 + 3 反例）；写 `engine.js`（alloc：调 pick → NO_FIT → 分配登记 used；free：调 release；每步 check），在 G1 上两策略各跑到第 7 步贴首个分岔。
> ② **孔晴**：写 `pick_first.js`；用你的 6 步表做单测：第 4 步必须 `{index:1,start:300,len:340}`、第 5 步 `{index:0,start:0,len:100}`、第 6 步 `null`。
> ③ **聂君羽**：写 `pick_best.js`；用你的 7 步表单测：第 7 步 `{index:0,start:0,len:100}`，并断言分配后 `A5.start === 0`（三项指标相同，不能只比指标）。
> ④ **邓海锋**：`index.html` 接 `engine.js`，按步列出表：步 | 操作 | 结果(ok/reason) | free 块表 | alloc 表；先只跑首次适应（Day4 再加切换与布局）；跑完重新部署，两个网址都 200。
> ⑤ **崔清剑**：写 `merge.js`（只按编号校验 DUP_FREE，仅左/仅右/两侧/不合并，合并后按 start 排序，返回 mergeType）；发布任务单；收口核对。
>
> 今日卡点：`check.js` 过 3 反例；五个文件能被 `engine.js` 调用跑通 G1–G3；每步 check=OK；release 在 G3 得到 left/right/both 各一次；页面按步列出。
> ⚠ 页面先别写死结论数字（如「第 7 步分岔」），Day 4 实跑后再填。

## 二、分人任务卡

| 成员 | 今日任务 | 交付物 | 截止 |
| --- | --- | --- | --- |
| 杨涵 | 补 `check.js`（4 正例 + 3 反例）；写 `engine.js`；G1 上两策略跑到第 7 步 | `src/check.js`、`src/engine.js` + 两段输出 | 22:00 |
| 孔晴 | `pick_first.js`；6 步单测断言 3 条 | `src/pick_first.js` + 测试输出 | 22:00 |
| 聂君羽 | `pick_best.js`；7 步单测（含 `A5.start===0`） | `src/pick_best.js` + 测试输出 | 22:00 |
| 邓海锋 | 页面接 engine，按步列出（先首次适应）；重部署；两网址 200 | `index.html` + 截图 + 网址 | 22:00 |
| 崔清剑 | `merge.js`；发布任务单；核收件；22:00 收口、写 `Day3_卡点自查.md`、提交 | `src/merge.js` + 收口消息 | 22:20 |
| 全员 | 参照 `verify_ops.py` 的输出对拍（它是独立 Python 实现，可当参照系） | 一句话差异说明（无差异也写） | 22:00 |

## 三、崔清剑自己的今日任务清单

| 时间 | 动作 | 产出 |
| --- | --- | --- |
| 19:00–19:10 | 发主消息（含 5 个函数签名 + 目录约定）；附 `docs/Day2_验收记录.md` | 群消息 |
| 19:10–20:00 | 写 `src/merge.js`：`release(state, id)`；`DUP_FREE` 不改状态；左邻 `b.start+b.len===start`、右邻 `b.start===start+len`；四种合并；按 start 重排；`mergeType` 取 `none/left/right/both`；**返回新对象，不原地改** | `src/merge.js` |
| 20:00–20:30 | 用 G3 序列跑 `release`：第 8 步 left、第 10 步 right、第 11 步 both；再补一条 DUP_FREE（重复释放 A1）与一条不存在编号 | 测试输出 |
| 20:30–21:30 | 核收件（随到随看）：pick_first / pick_best 的 index 口径是否「free 升序下标」；engine 是否每步调 check；页面表字段是否齐全 | 逐份回一句话 |
| 21:30–22:00 | 把五份拼起来跑 G1/G2/G3 两策略：每步 check=OK；G1 第 7 步分岔；G2 第 7 步 NO_FIT；G3 三合并齐 | 一份实跑记录 |
| 22:00–22:20 | 写 `docs/Day3_卡点自查.md`；commit（记 SHA）；群里收口 | 提交 + 收口 |

## 四、Day 3 收口消息（22:20 发，模板）

> 【Day3 收口】题目五
> 五文件：merge.js ✅　check.js（补全后 3 反例全过）✅　engine.js ✅　pick_first.js ✅　pick_best.js ✅
> 实跑：G1 第 7 步分岔 ✅　G2 第 7 步 NO_FIT（freeTotal 90 / maxFree 80）✅　G3 left @8 / right @10 / both @11 ✅　每步 check=OK ✅
> 页面：按步列表已上线（先首次适应）　网址：https://group-17-topic5.pages.dev/ （200）
> 今日提交：`______`
> 明日 Day 4：联调、六份轨迹导出与逐格比对；页面加切换与布局。

## 五、没交怎么办

22:00 仍缺件只私聊一次。Day 4 是联调日，任何缺件都必须在 22:20 前见结果；实在来不了的，把半成品发群，由同模块交叉的人接着写完（Day 4 也是两人互查日）。
