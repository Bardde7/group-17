# Day 5 失败不动状态核验（崔清剑 · 2026-12-21 夜）

- 对应 Day 5 任务：「核对失败步骤后状态未被破坏（三条不变量仍成立），把『失败不动状态』写进说明」
- 工具：`tests/verify_fail_state.mjs`（仓库根目录运行 `node tests/verify_fail_state.mjs`），使用主仓库 `src/engine.js`（`main@d3f4aef`，`metrics.result` 已修）与 `data/ops.json`、`data/min_case.json`
- 结果：**3/3 通过**；「失败不动状态」已写入 `docs/模型说明.md` §9

```
✅ G2 两策略第 7 步 NO_FIT：状态前后逐字段相同、check=OK、缺口 10
✅ MIN 两策略第 4 步 NO_FIT：失败不动状态、缺口 50、四步同构
✅ 聂君羽序列（100/200/free A1/400）：第 4 步 NO_FIT、缺口 60、两策略同结果

结果：通过 3 项，失败 0 项
```

## 1. 失败步核对口径

失败步只做三件事：写入 `steps`（`ok=false`、`reason=NO_FIT`）、把 `metrics.result` 记为 `NO_FIT`、调用 `check(state)`；**不**修改 `total / free / alloc / used`。对每一步比较「操作前 state」与「操作后 state」的四个字段，必须逐字段相同。

## 2. 两次实测（与队友文档核对一致）

### G2（data/ops.json，两策略相同）

| 项 | 值 |
| --- | --- |
| 失败步 | 第 7 步 `alloc A6 = 90` |
| 失败前 state | `free=[{290,10},{560,80}]`；`alloc={A1:{0,200}, A5:{200,90}, A3:{300,200}, A4:{500,60}}`；`used=[A1,A2,A3,A4,A5]` |
| 失败后 state | 同上（逐字段相同） |
| metrics | `{freeTotal:90, maxFree:80, freeBlocks:2, result:'NO_FIT'}` |
| 缺口 | 90 − 80 = **10** |
| 失败步 check | `OK` |

### MIN（data/min_case.json：A1=300 → A2=100 → free A1 → A3=350，两策略相同）

| 项 | 值 |
| --- | --- |
| 失败步 | 第 4 步 `alloc A3 = 350` |
| 失败前 state | `free=[{0,300},{400,240}]`；`alloc={A2:{300,100}}`；`used=[A1,A2]` |
| 失败后 state | 同上（逐字段相同） |
| metrics | `{freeTotal:540, maxFree:300, freeBlocks:2, result:'NO_FIT'}` |
| 缺口 | 350 − 300 = **50** |
| 失败步 check | `OK` |

### 附：聂君羽文档的另一条 4 步序列（A1=100 → A2=200 → free A1 → A3=400）

第 4 步 `NO_FIT`；`freeTotal=440`、`maxFree=340`、缺口 **60**；失败前后相同、check=OK、两策略 4/4 步同结果——与他的文档一致。

## 3. 三条不变量在失败步后仍成立（为什么 check=OK 不是碰巧）

- **不重叠 / 覆盖 [0,640)**：失败不改 `free` 与 `alloc`，失败前成立则失败后仍成立；
- **守恒**：`Σalloc + Σfree` 未变（G2：550 + 90 = 640；MIN：100 + 540 = 640）；
- **已合并**：`free` 未变，相邻空闲块状态未变。

## 4. 一句话结论（可直接进报告）

> 申请失败是「申请层」的判定，不是状态变更：`NO_FIT` 步的 `ok=false`、`reason=NO_FIT`、`metrics.result=NO_FIT`，而 `free / alloc / used` 与失败前逐字段相同，三条不变量仍成立。缺口始终是正数 `申请量 − maxFree`，与 `freeTotal` 是否够用无关——G2 总量 90 恰好等于请求仍失败，MIN 总量 540 远超请求 350 仍失败。
