# 题目五 Day 6｜边界用例：两个同长空闲块取低地址（聂君羽）

- 日期：2026-12-22（Day 6）
- 角色：聂君羽（角色三·最佳适应）
- 交付物：`docs/Day6_边界_同长_聂君羽.md`
- 依据：模型说明 v1.0（空闲块按 `start` 升序；最佳适应取 `len` 最小者，`len` 相同取 `start` 最小者）；主仓库 `main@d3f4aef` 的 `src/pick_best.js`、`src/pick_first.js`、`src/engine.js`、`src/merge.js`、`src/check.js`
- 实跑环境：Node v22.22.2；7 步样例分别用 `strategy='first'` 与 `'best'` 跑完整主循环，并直接用 `pickBest(state6, 60)` 断言
- 区间约定：`total = 640`，半开区间 `[start, start + len)`；`free` 按 `start` 升序

## 0. 结论速览

| 检查项 | 结果 |
| --- | --- |
| 7 步同长样例 | `A1=100, A2=100, A3=100, A4=340, free A1, free A3, alloc A5=60` |
| 第 6 步结束空闲块 | `[{start:0,len:100}, {start:200,len:100}]`（**两个同长 100 的候选块**） |
| 第 7 步请求 | `A5=60` |
| `pickBest(state6, 60)` | **`{index:0, start:0, len:100}`**（取低地址块） |
| 第 7 步分配结果 | `A5 = {start:0, len:60}`，尾块 `[60,100) 40` |
| 第 7 步后 `free` | `[{start:60,len:40}, {start:200,len:100}]` |
| 第 7 步指标 | `freeTotal=140 / maxFree=100 / freeBlocks=2 / result=OK` |
| `A5.start === 0` 断言 | **通过** |
| 三项指标能否单独证明取低地址 | **不能**（取高地址块时三项指标也完全相同，见 §4） |
| `len = 0` 空闲块 | 全程无；7 步 `check` 全为 `OK` |
| 首次适应与最佳适应 | 7/7 步结果相同（本样例第 7 步两者都取 `[0,100)`；本用例作用是验证 BF 平局规则） |

**一句话结论**：第 6 步后 `[0,100)` 与 `[200,300)` 两块等长，`pickBest(state6, 60)` 按“同长取 `start` 最小”返回 `idx0, start=0, len=100`，分配后 `A5.start=0`；若误取高地址块，`freeTotal/maxFree/freeBlocks` 仍是 `140/100/2`，所以证明正确性必须断言 `A5.start` 或 `free` 的起始地址，不能只看三项指标。

## 1. 7 步同长样例与逐步实跑

### 1.1 操作序列

| 步 | 操作 | 说明 |
| --- | --- | --- |
| 1 | `alloc A1=100` | 占 `[0,100)`，余 `[100,640)` |
| 2 | `alloc A2=100` | 占 `[100,200)`，余 `[200,640)` |
| 3 | `alloc A3=100` | 占 `[200,300)`，余 `[300,640)` |
| 4 | `alloc A4=340` | 恰好用完 `[300,640)`，空闲块数为 0（无 `len=0` 残块） |
| 5 | `free A1` | 空闲 `[0,100)` |
| 6 | `free A3` | 空闲 `[0,100)` 与 `[200,300)`，两块等长 100，中间隔着 A2 |
| 7 | `alloc A5=60` | 两个等长候选取低地址 `[0,100)` |

### 1.2 每步选块、布局、指标（首次适应 / 最佳适应）

两策略每一步的返回与状态逐字段相同，下表选块列同时列出 `pickFirst` / `pickBest` 的返回值：

| 步 | 操作 | `pickFirst` 返回 | `pickBest` 返回 | `ok / reason` | `free`（按 `start` 升序） | `alloc` | freeTotal / maxFree / freeBlocks | `metrics.result` | `check` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | alloc A1=100 | `{index:0,start:0,len:640}` | 同左 | `true / OK` | `[100,640) 540` | A1 `[0,100)` | 540 / 540 / 1 | OK | OK |
| 2 | alloc A2=100 | `{index:0,start:100,len:540}` | 同左 | `true / OK` | `[200,640) 440` | A1 `[0,100)`、A2 `[100,200)` | 440 / 440 / 1 | OK | OK |
| 3 | alloc A3=100 | `{index:0,start:200,len:440}` | 同左 | `true / OK` | `[300,640) 340` | A1 `[0,100)`、A2 `[100,200)`、A3 `[200,300)` | 340 / 340 / 1 | OK | OK |
| 4 | alloc A4=340 | `{index:0,start:300,len:340}` | 同左 | `true / OK` | `∅` | A1、A2、A3、A4 `[300,640)` | 0 / 0 / 0 | OK | OK |
| 5 | free A1 | —（释放步） | — | `true / OK` | `[0,100) 100` | A2 `[100,200)`、A3 `[200,300)`、A4 `[300,640)` | 100 / 100 / 1 | OK | OK |
| 6 | free A3 | —（释放步） | — | `true / OK` | `[0,100) 100`、`[200,300) 100` | A2 `[100,200)`、A4 `[300,640)` | 200 / 100 / 2 | OK | OK |
| 7 | alloc A5=60 | `{index:0,start:0,len:100}` | **`{index:0,start:0,len:100}`** | `true / OK` | `[60,100) 40`、`[200,300) 100` | A2 `[100,200)`、A4 `[300,640)`、A5 `[0,60)` | 140 / 100 / 2 | OK | OK |

补充：第 4 步 A4=340 正好用尽 `[300,640)`，不产生 `len=0` 的空闲块；第 6 步后 `free` 有两块：`{start:0,len:100}`（下标 0）与 `{start:200,len:100}`（下标 1），两者长度都为 100，且都满足 `len >= 60`，构成同长平局。

## 2. 第 7 步同长平局与断言

第 6 步结束状态（两策略相同）：

```text
free  = [{start:0, len:100}, {start:200, len:100}]
alloc = {A2:{start:100,len:100}, A4:{start:300,len:340}}
used  = ["A1","A2","A3","A4"]
```

第 7 步 `alloc A5=60` 的候选集：`[0,100)`（len 100）与 `[200,300)`（len 100）。候选集中两块 `len` 同为 100，按 v1.0 规则“`len` 相同取 `start` 最小者”，应取 `start=0` 的低地址块，而不是下标 1 的 `[200,300)`。

实跑断言（Node `node:assert/strict`）均通过：

```js
assert.deepEqual(pickBest(state6, 60), { index: 0, start: 0, len: 100 });
assert.equal(after7.state.alloc.A5.start, 0);
assert.deepEqual(after7.state.alloc.A5, { start: 0, len: 60 });
assert.deepEqual(after7.state.free, [
  { start: 60, len: 40 },
  { start: 200, len: 100 }
]);
assert.deepEqual(after7.metrics, {
  freeTotal: 140, maxFree: 100, freeBlocks: 2, result: 'OK'
});
```

- `pickBest(state6, 60)` 返回 `{index:0, start:0, len:100}`，与“同长取低地址”一致。
- `apply(state6, A5=60, 'best')` 实际写入 `alloc.A5 = {start:0, len:60}`，即 **`A5.start === 0`**。
- 分出的尾块为 `[60,100)` 长度 40，保留在原低地址块内；高地址的 `[200,300)` 100 未被切分。
- 7 步的 `free` 都没有 `len=0` 的块，每步 `check(state)` 都为 `OK`。

## 3. 为什么三项指标不能证明“取的是低地址块”

构造反事实：若 `pickBest` 错误地取了高地址块 `[200,300)`（下标 1），则 A5 占 `[200,260)`，尾块为 `[260,300) 40`，最终布局如下：

| 取法 | `pickBest` 返回 | 第 7 步 A5 | 第 7 步后 `free` | freeTotal | maxFree | freeBlocks | `result` | `check` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **正确：低地址** | `{index:0,start:0,len:100}` | `[0,60)` | `[60,100) 40`、`[200,300) 100` | **140** | **100** | **2** | OK | OK |
| 错误：高地址 | `{index:1,start:200,len:100}` | `[200,260)` | `[0,100) 100`、`[260,300) 40` | **140** | **100** | **2** | OK | OK |

两行的 `ok / reason`、`freeTotal`、`maxFree`、`freeBlocks`、`metrics.result`、`check` 全部相同；若只断言“申请成功、空闲总量 140、最大块 100、空闲块数 2”，**无法发现取错块**。唯一能区分的是地址信息：

- 正确：`alloc.A5.start === 0`（且 `free` 的起点为 60、200）；
- 错误：`alloc.A5.start === 200`（且 `free` 的起点为 0、260）。

因此本用例把断言落在 **`pickBest` 返回的 `start/index`、`alloc.A5.start === 0` 与 `free` 块地址** 上，三项指标只作为辅助检查，不作为“取到低地址块”的证明。

## 4. 与首次适应的对照说明

在 7 步同长样例中，首次适应与最佳适应 7/7 步结果一致：前 6 步状态完全相同且没有同长分岔；第 7 步首次适应按地址升序取第一个够用块 `[0,100)`，最佳适应按“同长取 `start` 最小”也取 `[0,100)`。因此本样例验证的是**最佳适应的同长平局规则**，不是策略分岔；策略分岔仍看 G1 第 7 步（`[0,200)` 与 `[400,500)` 同时够用时，FF 取前者、BF 取后者）。

## 5. 复现

- 用主仓库 `main@d3f4aef` 的 `src/engine.js`、`src/pick_best.js`、`src/pick_first.js`、`src/merge.js`、`src/check.js`。
- 依次对 7 个操作执行 `apply(state, op, strategy)`，`strategy` 分别取 `'first'` 与 `'best'`；记录每步 `pickFirst` / `pickBest` 返回、`ok / reason`、`free / alloc / used`、`metrics`、`check`。
- 第 6 步后用 `pickBest(state6, 60)` 直接断言返回 `{index:0, start:0, len:100}`；再对第 7 步 `apply` 结果断言 `alloc.A5.start === 0`、`alloc.A5 = {0,60}` 与 `free = [{60,40},{200,100}]`。
- 实跑结果：7 步 × 2 策略共 14 步，`check` 全为 `OK`，无 `len=0` 空闲块，上述断言全部通过；两策略 7/7 步无差异。
