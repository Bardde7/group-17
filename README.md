# 题目五　连续内存分配与碎片问题验证

汕头大学　操作系统原理课内实践　第 17 组

**研究问题**：空闲内存总量足够时，为什么一次连续内存申请仍可能失败？最佳适应依据什么标准作选择？

## 1. 模型参数

- 内存总长：`640`，地址范围 `0–639`，采用半开区间 `[start, start + len)`。
- 初始状态：整块内存空闲 `[0, 640)`。
- 申请量：正整数；不计管理开销；不做内存紧缩。
- 每组操作序列不超过 20 步；每组内的申请编号从 `A1` 开始，按申请出现顺序编号，释放后不复用。
- 两种策略从同一初始状态、同一操作序列出发：
  - **首次适应**：按地址升序找第一个长度足够的空闲块。
  - **最佳适应**：在所有长度足够的空闲块中选长度最小者；同长时取起始地址最低者。
  - 两者都从命中块首地址分配，剩余部分切成尾块。
- 释放时按编号撤销登记，并与左右相邻空闲块合并；编号不存在或已释放记为重复释放，失败操作不改变状态。

## 2. 分工

| 成员 | 角色 | 主要职责 |
| --- | --- | --- |
| 崔清剑（组长） | 角色四 | 释放与合并、状态检查；人工推演表；统稿终审与提交 |
| 杨涵 | 角色一 | 内存模型与约束、三条不变量 |
| 孔晴 | 角色二 | 首次适应 |
| 聂君羽 | 角色三 | 最佳适应 |
| 邓海锋 | 角色五 | 演示、部署与比较；三组输入、布局与指标页面 |

> **分工调整说明**：任务书把“人工推演”列在成员五职责中，同时允许“按实际调整分工并写入 README”。本组把人工推演表的主责调整到角色四（崔清剑，见十五天排期 Day 6），角色五（邓海锋）参与逐格核对并在演示页回放该序列。

## 3. 当前目录

```text
.
├── README.md
├── index.html          # 交互页面：策略切换 / 单步回放 / 非法操作提示 / 0–639 布局 / 四项指标
├── package.json        # Node 以 ES module 方式运行 src/ 下的模块
├── data/
│   ├── ops.json        # G1 常规对照 / G2 碎片致失败 / G3 覆盖三种合并
│   └── min_case.json   # MIN 最小碎片序列（4 步预置案例）
├── src/
│   ├── engine.js       # 主循环引擎
│   ├── check.js        # 三条不变量检查
│   ├── merge.js        # 释放与相邻空闲块合并
│   ├── pick_first.js   # 首次适应
│   ├── pick_best.js    # 最佳适应
│   └── export_trace.js # 导出 G1–G3 × first/best 六份轨迹
├── trace/
│   ├── G1_first.json
│   ├── G1_best.json
│   ├── G2_first.json
│   ├── G2_best.json
│   ├── G3_first.json
│   └── G3_best.json
├── docs/              # 组长整理资料与已交付文档：模型说明 v1.0、Day1–6 验收/卡点/任务分配、合并案例、失败不动状态、杨涵 Day5/6 等；含 assets/、day2/、day3/、day4/
├── hand/              # 人工推演表_崔清剑.md
├── tests/             # merge_selftest / verify_fail_state / verify_hand_g3 / verify_traces
└── verify_ops.py       # 三组输入的独立校验脚本（本地工具）
```

## 4. 输入案例

| 组 | 用途 | 关键结果（首次适应 / 最佳适应） |
| --- | --- | --- |
| `G1` 常规对照 | 两策略在同一序列上分岔 | 第 7 步开始布局不同；第 9 步释放 A2 时 FF 两侧合并、BF 仅左合并 |
| `G2` 碎片致失败 | “总量够、最大空闲块不够” | 第 7 步 A6 申请 90 失败；此时空闲总量 90、最大空闲块 80；两策略相同 |
| `G3` 覆盖三种合并 | 仅左、仅右、两侧合并 | 第 8 步仅左合并、第 10 步仅右合并、第 11 步两侧合并 |

`data/ops.json` 为数组，每组对象为 `{ id, ops }`；申请操作为 `{ type: "alloc", id, size }`，释放操作为 `{ type: "free", id }`，释放引用原申请编号。每组均不超过 20 步，申请编号不重复，所有操作序列都通过三条不变量检查（不重叠、守恒、相邻空闲已合并）。失败操作的状态保持不变。

### 最小碎片序列（MIN）

`data/min_case.json` 是独立的预置案例，不改动 `ops.json` 的 G1–G3：

`A1` 申请 300 → `A2` 申请 100 → 释放 `A1` → `A3` 申请 350。

第 4 步 `A3` 失败：`freeTotal=540`、`maxFree=300`、`freeBlocks=2`，空闲总量够但最大空闲块不够，缺口 `350-300=50`，返回 `NO_FIT`，失败后状态不变。两种策略在此序列上结果相同。

## 5. 本地预览与校验

```powershell
# 用任意静态文件服务器预览页面
python -m http.server 8000

# 校验三组输入（使用本机 Python + 标准库）
python verify_ops.py

# 用正式引擎运行 G1–G3 × first/best，导出六份轨迹
node src/export_trace.js
```

页面直接 `import ./src/engine.js`，使用仓库内的正式引擎。页面功能：G1 / G2 / G3 / MIN 切换、首次适应 / 最佳适应切换、单步执行 / 重置、自动播放 / 暂停、带 0–639 地址的条状布局、四项指标卡（freeTotal / maxFree / freeBlocks / 本步结果）。失败时在“本步结果”和表格“缺口”列显示 `NO_FIT` 与 `申请量 - maxFree`；G2 第 7 步同步显示缺口 10，MIN 第 4 步显示缺口 50。页面不写死“第几步分岔”之类的结论数字，表格、布局和指标都由引擎运行结果生成。

页面底部有独立的“非法操作提示（独立演示区）”，不修改 G1–G3 / MIN 数据，只使用临时状态演示 DUP_FREE（重复释放）、BAD_SIZE（非正申请）、DUP_ID（重复编号），显示返回码与“状态不变”。

## 6. 演示地址

- **Cloudflare Pages（主）**：<https://group-17-topic5.pages.dev/>
- **GitHub Pages（备用）**：<https://bardde7.github.io/group-17/>

Day 4 页面已接入正式引擎 `src/engine.js`，支持策略切换、单步 / 重置、0–639 布局和四项指标；G1 第 7 步两策略截图见 `docs/`。

Day 5 页面增加 `data/min_case.json` 预置案例「最小碎片序列」，失败时显示 `NO_FIT` 与缺口；截图见 `docs/Day5_MIN_step4.png`，G2 同步显示缺口见 `docs/Day5_G2_step7.png`。首次适应实跑记录见 `docs/Day5_首次适应_碎片失败.md`（孔晴），最佳适应实跑记录见 `docs/Day5_最佳适应_碎片失败.md`（聂君羽）。

Day 4 收尾：`src/engine.js` 已按验收记录修复 `metrics.result`（G2 第 7 步为 `NO_FIT`），并补齐 `src/export_trace.js` 与 `trace/` 六份轨迹；`node src/export_trace.js` 实跑输出 G1 首分岔第 7 步、G2/G3 两策略 steps 相同。该修复版/轨迹为依据 Day 4 验收记录补齐的版本，官方文件到位后可替换。

Day 6 页面增加自动播放 / 暂停按步推进，以及独立演示区的 DUP_FREE / BAD_SIZE / DUP_ID 提示；截图见 `docs/Day6_单步回放.png`、`docs/Day6_非法操作提示.png`。`docs/` 已并入组长 `Day5_核对记录.md`、修订后的 Day5 两份对照文档、杨涵的 `Day5_最小碎片序列.md`、`Day6_不变量抽查_杨涵.md`，以及 Day6 边界文档 `Day6_边界_等长_孔晴.md`、`Day6_边界_同长_聂君羽.md`。

Day 7 页面增加“两策略并列对照”区块：可选序列和步，左右并排 first / best 的 free 块表、alloc 表、三项指标（freeTotal / maxFree / freeBlocks）与步结果；差异格红色高亮。G1 显示“首个不同步：第 7 步”，G2/G3/MIN 显示“两策略全程相同”。截图见 `docs/Day7_并列对照.png`。

Day 8 已并入对齐后的 `data/case_c.json`（孔晴 9 步反例，FF 9/9 成功、BF 第 9 步 NO_FIT、缺口 10）、备选 `data/case_d.json`、`tests/verify_counterexample.mjs`（6/6 通过）、Day7 指标统计/反例/复核/周中评审/复核记录，以及 `report/03_最佳适应.md`、`report/04_指标取舍.md`。页面自动出现“反例 C”（9 步）预设，并列对照显示四项指标；已生成 `report/figures/fig1–fig5` 与 `report/图注与截图清单.md`。

Day 9 收尾：已并入 `report/01_模型与不变量.md`、`docs/Day7_分岔定位_崔清剑.md`、`docs/Day7_卡点自查.md`、`docs/Day8_复核记录.md`、`docs/Day8_卡点自查.md`、`docs/Day9_任务分配.md`；`report/02_首次适应.md`、`report/03_最佳适应.md`、`report/04_指标取舍.md` 已用修订版（02 标题改为 `# 02 首次适应`，04 已补“取值时点”列，三节证据基线均为 `d113799`）。

Day 9 交互汇总：已并入三段原始记录 `docs/Day9_交互1_杨涵.md`、`docs/Day9_交互2_孔晴.md`、`docs/Day9_交互3_聂君羽.md`，证据 `docs/Day9_交互3_实跑输出.txt`、`data/model_case_1.json`、`tests/verify_model_case.mjs`，以及汇总 `docs/模型交互记录.md`。`tests/verify_model_case.mjs` 与 `tests/verify_counterexample.mjs` 实跑均通过。

Day 10 交叉复核：已并入 `docs/Day9_交互记录抽查.md`、`docs/Day9_卡点自查.md`、`docs/Day10_任务分配.md`、`docs/Day10_交叉复核_崔清剑.md`、`docs/Day10_交叉复核_杨涵.md`、`docs/Day10_交叉复核_孔晴.md`、`docs/Day10_交叉复核_聂君羽.md`、`docs/Day10_交叉复核_邓海锋.md`；杨涵交互1补证版（WorkBuddy，15 步序列）及 `docs/Day9_交互1_杨涵_对话截图.png` 已更新，`docs/模型交互记录.md` 交互1同步改；`report/02`、`report/03`、`report/04` 的末行已更新到“证据基线 d113799；主仓库最新 e694725”。`data/ops.json` 与 Day2 原版 SHA-256 一致，`tests/verify_hand_g3.mjs` 14/14、`tests/verify_check_review.mjs` 通过。

## 7. 组长资料包

主仓库已按组长 `并入说明.txt` 并入 `题目五_组长整理资料.zip` 的 `docs/`、`hand/`、`tests/`，保留原路径与文件名：`docs/assets/`、`docs/day2/`、`docs/day3/`、`docs/day4/` 均保持。组长资料包提供 4 个 Node 零依赖自检脚本，实跑结果：

- `node tests/merge_selftest.mjs`：通过 6 项
- `node tests/verify_fail_state.mjs`：通过 3 项
- `node tests/verify_traces.mjs`：通过 5 项
- `node tests/verify_hand_g3.mjs`：通过 14 项

四次自检全部通过（失败 0 项）。
