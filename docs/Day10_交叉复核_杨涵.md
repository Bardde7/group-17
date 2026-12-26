# Day 10 交叉复核 · 杨涵（核聂君羽 pick_best.js）

## 六项必写

1. **核对对象**：聂君羽 `src/pick_best.js`（最佳适应选块函数），核对项：最小够用块、同长取 start 最低、以及三个基准样例的返回值。

2. **核对方法**：逐行读 `pickBest(state, size)` 实现（主仓库 `src/pick_best.js`，commit e694725），按任务表基准数字手推三个样例：

   - 过滤条件 `block.len < size` continue——长度不足不进候选集；
   - 更新条件 `block.len < bestLen || (len 相同 && start 更低)`——候选中取 len 最小，同长取 start 最低；
   - 纯读不改 state；无候选返回 null。

3. **数字证据**（手推三例）：

   - 7 步同长样例（state6 free=[{0,100},{200,300)}，即 [0,100) 与 [200,300) 两块各长 100）：`pickBest(state6, 60)` → 两块 len 均为 100 ≥ 60，第二块 start=200 不低于 0，不替换 → 返回 `{index:0, start:0, len:100}`，A5.start=0 ✓；
   - G1 第 7 步（free=[{0,200},{400,100}），A5=120）：第一块 len=200 入选，第二块 len=100 < 200 替换入选 → 返回 `{index:1, start:400, len:100}` ✓；
   - MIN 第 4 步（maxFree=300 < 请求 350）：所有块 len < 350 全被过滤，bestIndex=-1 → 返回 `null` → engine 转 NO_FIT ✓。

4. **结论句**：核对了聂君羽的 pick_best.js 选块逻辑，未发现问题——最小够用、同长取 start 最低两个规则实现正确，三个基准样例返回值与任务表基准数字逐一对上；函数纯读、无候选返回 null 的约定也符合 v1.0 接口。

5. **发现与修复**：无（无需修复项）。

6. **证据路径**：主仓库 `src/pick_best.js`（commit e694725）；报告节 `report/03_最佳适应.md` 的规则描述与该实现一致（同长边界 7 步样例 A5.start=0 写法吻合）。


