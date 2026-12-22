// src/export_trace.js —— Day4：用正式引擎导出六份轨迹 JSON（表2 约定）
// 运行：仓库根目录 node src/export_trace.js；产物：trace/G*_{first|best}.json
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { initialState, apply } from './engine.js';

const G = JSON.parse(readFileSync(new URL('../data/ops.json', import.meta.url), 'utf8'));
const groups = Array.isArray(G)
  ? G
  : Object.entries(G).map(([id, v]) => ({ id, ops: Array.isArray(v) ? v : v.ops }));
mkdirSync(new URL('../trace/', import.meta.url), { recursive: true });

const out = {};
for (const g of groups) {
  for (const strategy of ['first', 'best']) {
    let state = initialState();
    const init = state;
    const steps = g.ops.map((op, idx) => {
      const r = apply(state, op, strategy);
      state = r.state;                        // 失败步状态不动，续跑
      return {
        i: idx + 1, op, ok: r.ok, reason: r.reason,
        free: r.state.free, alloc: r.state.alloc, metrics: r.metrics
      };
    });
    const trace = { groupId: g.id, strategy, total: init.total, initial: init, steps };
    const name = `${g.id}_${strategy}`;
    writeFileSync(new URL(`../trace/${name}.json`, import.meta.url), JSON.stringify(trace, null, 2));
    out[name] = trace;
    console.log(`${name}.json  ${steps.length} 步`);
  }
}

// ---- 自动核对（结论可直接发群） ----
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
if (out.G1_first && out.G1_best) {
  const k = out.G1_first.steps.findIndex((s, j) => !same(s, out.G1_best.steps[j]));
  console.log(`G1 首分岔步 = ${k + 1}（应为 7）`);
}
for (const s of ['first', 'best']) {
  const t = out[`G2_${s}`];
  if (t) {
    const st = t.steps[6];                    // 第 7 步
    console.log(`G2_${s} 第7步: ${st.reason}  freeTotal=${st.metrics.freeTotal}  maxFree=${st.metrics.maxFree}  result=${st.metrics.result}`);
  }
}
if (out.G3_first && out.G3_best) {
  console.log(`G3 两策略轨迹 ${same(out.G3_first, out.G3_best) ? '完全一致' : '有差异，需排查'}`);
}
