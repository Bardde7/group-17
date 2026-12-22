# Day 6 · 不变量抽查（杨涵）

## 一、G3「守恒」「已合并」抽查（step 7–11）

**方法**：读取 `trace/G3_first.json`（Day4 导出的正式引擎轨迹），逐扫描 step 7–11 的相邻空闲块对（若存在相邻相接的空闲块，即漏合并），并核对守恒（每步 freeTotal + allocTotal = 640）。

**脚本**（存为 `day6_check.py`，在仓库根目录运行 `python day6_check.py`）：

```python
# -*- coding: utf-8 -*-
"""G3 不变量抽查：扫描 step 7-11 的相邻空闲块对（漏合并则非空）+ 守恒核对"""
import json, sys
try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass

trace = json.load(open('trace/G3_first.json', encoding='utf-8'))
print(f"{trace['groupId']}_{trace['strategy']}：共 {len(trace['steps'])} 步")
for st in trace['steps']:
    if st['i'] < 7:
        continue
    free = st['free']
    freeTotal = sum(f['len'] for f in free)
    allocTotal = sum(a['len'] for a in st['alloc'].values())
    adj = [(free[k], free[k+1]) for k in range(len(free)-1)
           if free[k]['start'] + free[k]['len'] == free[k+1]['start']]
    cons = '守恒' if freeTotal + allocTotal == trace['total'] else '不守恒!'
    blocks = ', '.join(f"[{f['start']},{f['start']+f['len']})" for f in free)
    print(f"步 {st['i']:>2}：free = [{blocks}]　freeTotal={freeTotal} allocTotal={allocTotal} {cons}　相邻空闲块对 = {adj if adj else '无'}")
```

**运行结果**（在主仓库根目录运行 `python day6_check.py`，读取 trace/G3_first.json）：

```
G3_first：共 11 步
步  7：free = [[0,100)]　freeTotal=100 allocTotal=540 守恒　相邻空闲块对 = 无
步  8：free = [[0,200)]　freeTotal=200 allocTotal=440 守恒　相邻空闲块对 = 无
步  9：free = [[0,200), [400,500)]　freeTotal=300 allocTotal=340 守恒　相邻空闲块对 = 无
步 10：free = [[0,200), [300,500)]　freeTotal=400 allocTotal=240 守恒　相邻空闲块对 = 无
步 11：free = [[0,500)]　freeTotal=500 allocTotal=140 守恒　相邻空闲块对 = 无
```

**结论（预期）**：step 7–11 每步「相邻空闲块对 = 无」→ G3 三次合并（仅左 / 仅右 / 两侧）均正确执行，「已合并」不变量成立；每步 freeTotal + allocTotal = 640 →「守恒」成立。

## 二、自建漏合并对照（正常 vs 故意漏合并，6 步）

**构造方法**：占满 → 释放相邻两块 → 申请跨单块但不超过总空闲量。total=640，编号 A1 起。

| 步   | 操作        | 正常（合并）                 | 故意漏合并                                |
| --- | --------- | ---------------------- | ------------------------------------ |
| 1   | A1 申请 200 | OK，free = [200, 640)   | 同左                                   |
| 2   | A2 申请 200 | OK，free = [400, 640)   | 同左                                   |
| 3   | A3 申请 240 | OK，free = 空            | 同左                                   |
| 4   | 释放 A2     | OK，free = [200, 400)   | 同左                                   |
| 5   | 释放 A3     | 合并 → free = [200, 640) | 不合并 → free = [200, 400) + [400, 640) |
| 6   | A4 申请 440 | OK（整块用尽）               | NO_FIT 假失败                           |

**三个关键数字**：

- **首次相邻相接步号 = 5**：释放 A3 后，[200, 400) 与 [400, 640) 在地址 400 处相接（200 + 200 = 400）；
- **首次假失败步号 = 6**：A4 申请 440，漏合并模式下 freeTotal = 440 ≥ 440，但 maxFree = 240 < 440，NO_FIT；
- **缺口 = 200**（440 − 240）。

**对照结论**：正常模式下第 5 步两块合并成整块 [200, 640)，第 6 步申请 440 成功（整块用尽，无 0 长空闲块、无残块）；漏合并模式下两块不合并，第 6 步本可成功的申请假失败——这就是「已合并」不变量失效的直接后果。与 Day5 最小序列（缺口 50）同源不同例：都是「总量够、最大块不够」，本例把缺口放大到 200。

> 注：「故意漏合并」列为假设不合并的对照，不是引擎行为；引擎（merge.js）每步都会正确合并，故正常列即引擎真实输出。


