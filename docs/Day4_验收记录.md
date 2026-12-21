# Day 4 交付验收记录（组长崔清剑 · 2026-12-21）

- 验收对象：邓海锋 Day4 包（主仓库 `37151a2`、页面、两网址）、孔晴 G1 比对表、聂君羽 G2/G3 结论、杨涵 metrics 修复与 `export_trace.js`
- 验收方式：在 `题目五-Day4_组员交付/联跑/` 用主仓库 src + 杨涵 Day4 修复版 `engine.js` 实跑 `node src/export_trace.js`，生成六份轨迹并校验 schema（6/6 通过）；逐项核对四人书面结论
- 结论：**Day 4 实质全部达成；剩 2 件事收尾——① 杨涵 `export_trace.js` 末行比较误报 G3「有差异」；② 修复版 engine / trace / docs 尚未同步进主仓库**

| 成员 | 交付 | 判定 | 要点 |
| --- | --- | --- | --- |
| 邓海锋 | `src/` 五文件进主仓库、页面四项功能、截图 | ✅ 通过（待重部署） | 主仓库已有 `src/`（commit `37151a2`）；两网址 200；页面：策略切换 / 单步·上一步·重置 / 0–639 条状布局 / 四项指标；截图 2 张。**主仓库 engine 还是旧的**（metrics.result 仍是 check 码），需等杨涵推修复版后重部署 |
| 孔晴 | `compare_G1` 逐格比对表 | ✅ 通过 | 9 步逐格核过：第 7 步 FF `A5 [0,80)`、free `[80,200),[400,500)`；BF `A5 [400,480)`、free `[0,200),[480,500)`；第 8/9 步与轨迹一致 |
| 聂君羽 | G2、G3 比对 + G1 BF 复核 | ✅ 通过 | G2 9/9 一致、step7 双 NO_FIT（90/80/2 块，缺口 10）；G3 11/11 一致，step8 仅左、step10 仅右、step11 两侧；G1 step7 BF pick `{index:1,start:400,len:100}` 正确 |
| 杨涵 | `metrics.result` 修复、`export_trace.js` | ⚠ 通过，1 处小修 | 修复版 engine 实跑：G2 step7 `metrics.result=NO_FIT` ✓；导出 6 份轨迹 9/9/9/9/11/11 步、schema 6/6 同构 ✓；**末行「G3 两策略轨迹 有差异」是误报**（比了含 `strategy` 字段的整个对象），G3 的 `steps` 逐字相同 |

## 1. 实跑输出（组长本机，Node v22）

```
G1_first.json 9 步 / G1_best.json 9 步 / G2_first.json 9 步 / G2_best.json 9 步 / G3_first.json 11 步 / G3_best.json 11 步
G1 首分岔步 = 7（应为 7）
G2_first 第7步: NO_FIT  freeTotal=90  maxFree=80  result=NO_FIT
G2_best 第7步: NO_FIT  freeTotal=90  maxFree=80  result=NO_FIT
G3 两策略轨迹 有差异，需排查        ← 误报，见下
```

**误报原因**：`same(out.G3_first, out.G3_best)` 把顶层 `strategy: "first" / "best"` 也比了。实测：

| 组 | steps 相等？ | 顶层差异键 |
| --- | --- | --- |
| G1 | 否（预期） | strategy, steps |
| G2 | 是 | 仅 strategy |
| G3 | 是 | 仅 strategy |

修法一行：把末行改成比较 `steps`，例如 `same(out.G3_first.steps, out.G3_best.steps)`（G1 的分岔判断本来就只比 steps，不受影响）。

## 2. schema 校验结果（组长，6/6 通过）

- 顶层键固定：`groupId, strategy, total, initial, steps`
- 每步键固定：`i, op, ok, reason, free, alloc, metrics`
- `metrics` 键固定：`freeTotal, maxFree, freeBlocks, result`；G2 step7 = `NO_FIT`
- 步数：G1 9、G2 9、G3 11

## 3. 主仓库现状与待同步（Day 5 上午收尾）

- 主仓库 `main@37151a2`：有 `src/`（check/engine/merge/pick_best/pick_first）、index.html、package.json、README；**无 `trace/`、无 `export_trace.js`**；`src/engine.js` 仍是修复前版本（聂君羽也指出 `metrics.result` 仍为 check 码）。
- 主仓库 `docs/` 缺：`Day3_验收记录.md`、`Day4_合并案例.md`、`模型说明.md` v1.0、两份 compare（孔晴/聂君羽）、Day5 材料。需邓海锋并入或组长给到后由邓推。
- 邓海锋的 `merge.js` 与组长版语义一致（58 步同结果、6/6 自测同样通过），**不必替换**，避免再引入差异；只需把杨涵修复版 `engine.js`、`export_trace.js`、`trace/` 六份推进主仓库并重部署。

## 4. Day 4 卡点判定

| 卡点 | 状态 |
| --- | --- |
| 主仓库 `src/` 到位、两网址 200 | ✅（但正式 engine 修复版待同步） |
| 六份轨迹同构、由正式引擎生成 | ✅（本地实跑通过；待入库） |
| G1 首分岔 7 + 根因 | ✅ |
| G2/G3 无差异 + 合并步 | ✅ |
| 三种合并前后块表 | ✅ `docs/Day4_合并案例.md` |
| 页面四项功能 | ✅ |
| `metrics.result` 修复 | ✅ 杨涵版通过；待入库 |
