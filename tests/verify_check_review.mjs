// tests/verify_check_review.mjs —— Day10 交叉复核：聂君羽核杨涵 src/check.js
// 运行（仓库根目录）：node tests/verify_check_review.mjs
// 覆盖：G1/G2/G3 六份轨迹共 58 步（含失败步）+ MIN/反例C/M1 共 40 个状态 + 四类负例
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { check } from '../src/check.js';
import { initialState, apply } from '../src/engine.js';

const root = new URL('..', import.meta.url);
const readJson = (rel) => JSON.parse(fs.readFileSync(new URL(rel, root), 'utf8'));
const clone = (x) => JSON.parse(JSON.stringify(x));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- 1) G1/G2/G3 共 58 步：引擎重放 + trace 状态双重检查 ----------
const groups = readJson('data/ops.json');
let traceSteps = 0;
let replaySteps = 0;
let traceOk = 0;
let replayOk = 0;
const failSteps = [];

for (const g of groups) {
  for (const strategy of ['first', 'best']) {
    const trace = readJson(`trace/${g.id}_${strategy}.json`);
    assert.equal(trace.steps.length, g.ops.length);

    // 1a) 直接对 trace 每步保存的 free/alloc 构状态调用 check
    for (const st of trace.steps) {
      traceSteps++;
      const state = {
        total: trace.total,
        free: st.free,
        alloc: st.alloc,
        used: []
      };
      const code = check(state);
      assert.equal(code, 'OK', `trace ${g.id}_${strategy} 第 ${st.i} 步 check=${code}`);
      if (code === 'OK') traceOk++;
    }

    // 1b) 用引擎重放同一序列，核对 apply 返回的 check 与独立调用 check(state)
    let state = initialState();
    g.ops.forEach((op, idx) => {
      replaySteps++;
      const r = apply(state, op, strategy);
      const code = check(r.state);
      assert.equal(r.check, 'OK', `重放 ${g.id}_${strategy} 第 ${idx + 1} 步 r.check=${r.check}`);
      assert.equal(code, 'OK', `重放 ${g.id}_${strategy} 第 ${idx + 1} 步 check=${code}`);
      if (code === 'OK') replayOk++;
      if (!r.ok) failSteps.push(`${g.id}_${strategy} 第 ${idx + 1} 步 ${r.reason}`);
      state = r.state;
    });
  }
}

assert.equal(traceSteps, 58, 'G1/G2/G3 六份轨迹总步数应为 58');
assert.equal(replaySteps, 58, '重放总步数应为 58');

// ---------- 2) MIN / 反例 C / 模型序列 M1：每步状态 check ----------
const extra = [
  ['MIN', readJson('data/min_case.json').ops],
  ['C', readJson('data/case_c.json').ops],
  ['M1', readJson('data/model_case_1.json').ops]
];
let extraStates = 0;
let extraOk = 0;
const extraFailSteps = [];
const extraSummary = [];
for (const [id, ops] of extra) {
  for (const strategy of ['first', 'best']) {
    let state = initialState();
    let okCount = 0;
    let failCount = 0;
    ops.forEach((op, idx) => {
      extraStates++;
      const r = apply(state, op, strategy);
      const code = check(r.state);
      assert.equal(code, 'OK', `${id}_${strategy} 第 ${idx + 1} 步 check=${code}`);
      assert.equal(r.check, 'OK');
      if (code === 'OK') extraOk++;
      if (r.ok) okCount++;
      else {
        failCount++;
        extraFailSteps.push(`${id}_${strategy} 第 ${idx + 1} 步 ${r.reason}`);
      }
      state = r.state;
    });
    extraSummary.push(`${id}_${strategy}: ${ops.length} 步，成功 ${okCount}、失败 ${failCount}`);
  }
}
assert.equal(extraStates, 40, 'MIN+C+M1 两策略总状态数应为 40');

// ---------- 3) 四类负例 ----------
const negatives = [
  {
    name: 'N1 alloc 与 free 重叠',
    state: { total: 640, free: [{ start: 0, len: 100 }], alloc: { A1: { start: 50, len: 100 } }, used: ['A1'] },
    expect: 'OVERLAP'
  },
  {
    name: 'N2 越界（alloc 超出 640）',
    state: { total: 640, free: [{ start: 0, len: 600 }], alloc: { A1: { start: 600, len: 100 } }, used: ['A1'] },
    expect: 'OUT_OF_RANGE'
  },
  {
    name: 'N3 相邻空闲块未合并（总长守恒，仅此一处）',
    state: { total: 640, free: [{ start: 0, len: 100 }, { start: 100, len: 200 }], alloc: { A1: { start: 300, len: 340 } }, used: ['A1'] },
    expect: 'UNMERGED'
  },
  {
    name: 'N4 总量不守恒（块均在界内且不重叠）',
    state: { total: 640, free: [{ start: 0, len: 100 }], alloc: { A1: { start: 200, len: 300 } }, used: ['A1'] },
    expect: 'NOT_CONSERVED'
  }
];

const negativeResults = [];
for (const n of negatives) {
  const before = clone(n.state);
  const code = check(n.state);
  assert.equal(code, n.expect, `${n.name} 应返回 ${n.expect}，实际 ${code}`);
  assert.ok(same(before, n.state), `${n.name} 调用 check 不应改写入参`);
  negativeResults.push(`${n.name} → ${code}（期望 ${n.expect}，入参未被修改）`);
}

// 正常状态对照
assert.equal(check(initialState()), 'OK');

// ---------- 输出 ----------
console.log(`G1/G2/G3 六份轨迹：${traceSteps} 步直接 check → ${traceOk} OK；重放 ${replaySteps} 步 → ${replayOk} OK`);
console.log(`轨迹中的失败步：${failSteps.length ? failSteps.join('；') : '无'}`);
console.log(`MIN/C/M1 两策略：${extraStates} 个状态 → ${extraOk} OK`);
for (const line of extraSummary) console.log(`  ${line}`);
console.log(`附加序列中的失败步：${extraFailSteps.length ? extraFailSteps.join('；') : '无'}`);
for (const line of negativeResults) console.log(`  ${line}`);
console.log(`汇总：共检查 ${traceSteps + extraStates} 个合法状态（58+40），全部 OK；4/4 负例全部被抓出；断言通过，退出码 0`);
