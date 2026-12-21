// src/export_trace.js —— 用正式引擎导出 G1/G2/G3 × first/best 六份轨迹
// 运行：node src/export_trace.js
// 输出：trace/G1_first.json ... trace/G3_best.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initialState, apply } from './engine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');
const groups = JSON.parse(fs.readFileSync(path.join(root, 'data', 'ops.json'), 'utf8'));
const traceDir = path.join(root, 'trace');
fs.mkdirSync(traceDir, { recursive: true });

function buildTrace(group, strategy) {
  const initial = initialState();
  let state = initial;
  const steps = [];
  for (let index = 0; index < group.ops.length; index++) {
    const op = group.ops[index];
    const result = apply(state, op, strategy);
    state = result.state;
    steps.push({
      i: index + 1,
      op,
      ok: result.ok,
      reason: result.reason,
      free: result.state.free,
      alloc: result.state.alloc,
      metrics: result.metrics
    });
  }
  return {
    groupId: group.id,
    strategy,
    total: initial.total,
    initial,
    steps
  };
}

const out = {};
for (const group of groups) {
  for (const strategy of ['first', 'best']) {
    const trace = buildTrace(group, strategy);
    out[`${group.id}_${strategy}`] = trace;
    fs.writeFileSync(
      path.join(traceDir, `${group.id}_${strategy}.json`),
      JSON.stringify(trace, null, 2) + '\n',
      'utf8'
    );
    console.log(`${group.id}_${strategy}.json  ${trace.steps.length} 步`);
  }
}

function firstDiffIndex(a, b) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) return i + 1;
  }
  return a.length === b.length ? null : n + 1;
}

const g1Diff = firstDiffIndex(out.G1_first.steps, out.G1_best.steps);
console.log(`G1 首分岔步 = ${g1Diff === null ? '无差异' : g1Diff}`);
console.log(
  `G2_first 第7步: ${out.G2_first.steps[6].reason}  ` +
  `freeTotal=${out.G2_first.steps[6].metrics.freeTotal}  ` +
  `maxFree=${out.G2_first.steps[6].metrics.maxFree}  ` +
  `result=${out.G2_first.steps[6].metrics.result}`
);
for (const [label, a, b] of [
  ['G2', out.G2_first.steps, out.G2_best.steps],
  ['G3', out.G3_first.steps, out.G3_best.steps]
]) {
  const same = JSON.stringify(a) === JSON.stringify(b);
  console.log(`${label} 两策略 steps ${same ? '相同' : '有差异'}`);
}
