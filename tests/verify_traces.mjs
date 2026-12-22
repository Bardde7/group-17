// tests/verify_traces.mjs —— 组长 Day4 校验：六份轨迹 schema 同构 + 与正式引擎逐格重算一致
// 运行（仓库根目录）：node tests/verify_traces.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { initialState, apply } from '../src/engine.js';
import { check } from '../src/check.js';

const root = new URL('..', import.meta.url);
const ops = JSON.parse(fs.readFileSync(new URL('data/ops.json', root), 'utf8'));
const TOP = ['groupId', 'initial', 'steps', 'strategy', 'total'];
const STEP = ['i', 'op', 'ok', 'reason', 'free', 'alloc', 'metrics'];
const METRIC = ['freeTotal', 'maxFree', 'freeBlocks', 'result'];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

let passed = 0;
let failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`✅ ${name}`); }
  catch (e) { failed++; console.log(`❌ ${name}\n   ${String(e.message).split('\n')[0]}`); }
}

const traces = {};
for (const g of ops) for (const s of ['first', 'best']) {
  const name = `${g.id}_${s}`;
  traces[name] = JSON.parse(fs.readFileSync(new URL(`trace/${name}.json`, root), 'utf8'));
}

// 1) 六份 schema 同构
test('六份轨迹顶层 / 步骤 / metrics 键完全同构', () => {
  for (const [name, t] of Object.entries(traces)) {
    assert.deepEqual(Object.keys(t).sort(), [...TOP].sort(), `${name} 顶层键不一致`);
    for (const st of t.steps) {
      assert.deepEqual(Object.keys(st).sort(), [...STEP].sort(), `${name} 第 ${st.i} 步键不一致`);
      assert.deepEqual(Object.keys(st.metrics).sort(), [...METRIC].sort(), `${name} 第 ${st.i} 步 metrics 键不一致`);
    }
  }
  assert.equal(Object.keys(traces).length, 6);
});

// 2) 每份与 engine 重算逐格一致（证明轨迹来自正式引擎，不是手填）
test('六份轨迹与 src/engine.js 重算逐格一致', () => {
  for (const g of ops) for (const s of ['first', 'best']) {
    const t = traces[`${g.id}_${s}`];
    assert.equal(t.groupId, g.id);
    assert.equal(t.strategy, s);
    assert.equal(t.total, 640);
    assert.deepEqual(t.initial, initialState(), 'initial 与 initialState() 不一致');
    assert.equal(t.steps.length, g.ops.length, `${g.id}_${s} 步数不符`);
    let state = initialState();
    t.steps.forEach((st, k) => {
      assert.equal(st.i, k + 1);
      assert.deepEqual(st.op, g.ops[k], 'op 与 ops.json 不一致');
      const r = apply(state, st.op, s);
      assert.equal(st.ok, r.ok, `${g.id}_${s} 第 ${st.i} 步 ok 不一致`);
      assert.equal(st.reason, r.reason, `${g.id}_${s} 第 ${st.i} 步 reason 不一致`);
      assert.ok(same(st.free, r.state.free), `${g.id}_${s} 第 ${st.i} 步 free 不一致`);
      assert.ok(same(st.alloc, r.state.alloc), `${g.id}_${s} 第 ${st.i} 步 alloc 不一致`);
      assert.ok(same(st.metrics, r.metrics), `${g.id}_${s} 第 ${st.i} 步 metrics 不一致`);
      assert.equal(check(r.state), 'OK', `${g.id}_${s} 第 ${st.i} 步 check 未过`);
      state = r.state;
    });
  }
});

// 3) 关键结论数值
test('G1 首个分岔步 = 7（前面逐步相同）', () => {
  const a = traces.G1_first.steps, b = traces.G1_best.steps;
  for (let k = 0; k < 6; k++) assert.ok(same(a[k], b[k]), `第 ${k + 1} 步应相同`);
  assert.equal(a[6].ok, true);
  assert.equal(b[6].ok, true);
  assert.ok(!same(a[6].free, b[6].free), '第 7 步布局应不同');
  assert.ok(same(a[6].free, [{ start: 80, len: 120 }, { start: 400, len: 100 }]));
  assert.ok(same(b[6].free, [{ start: 0, len: 200 }, { start: 480, len: 20 }]));
  // 第 7 步两项指标也不同：FF maxFree=120，BF maxFree=200（freeTotal 都是 220、块数都是 2）
  assert.equal(a[6].metrics.freeTotal, b[6].metrics.freeTotal);
  assert.equal(a[6].metrics.freeBlocks, b[6].metrics.freeBlocks);
  assert.notEqual(a[6].metrics.maxFree, b[6].metrics.maxFree);
});

test('G2 两策略 9 步全同；第 7 步 NO_FIT / freeTotal 90 / maxFree 80 / result NO_FIT', () => {
  const a = traces.G2_first.steps, b = traces.G2_best.steps;
  assert.ok(same(a, b));
  const s7 = a[6];
  assert.equal(s7.ok, false);
  assert.equal(s7.reason, 'NO_FIT');
  assert.deepEqual(s7.metrics, { freeTotal: 90, maxFree: 80, freeBlocks: 2, result: 'NO_FIT' });
  assert.ok(same(s7.free, [{ start: 290, len: 10 }, { start: 560, len: 80 }]));
});

test('G3 两策略 11 步全同；三种合并：8 仅左 / 10 仅右 / 11 两侧', () => {
  const a = traces.G3_first.steps, b = traces.G3_best.steps;
  assert.ok(same(a, b));
  assert.ok(same(a[7].free, [{ start: 0, len: 200 }]));                              // step8 释 A2：仅左
  assert.ok(same(a[8].free, [{ start: 0, len: 200 }, { start: 400, len: 100 }]));      // step9 释 A5：不合并
  assert.ok(same(a[9].free, [{ start: 0, len: 200 }, { start: 300, len: 200 }]));      // step10 释 A4：仅右
  assert.ok(same(a[10].free, [{ start: 0, len: 500 }]));                              // step11 释 A3：两侧
  assert.ok(same(a[10].alloc, { A6: { start: 500, len: 140 } }));
});

console.log(`\n结果：通过 ${passed} 项，失败 ${failed} 项`);
process.exit(failed === 0 ? 0 : 1);
