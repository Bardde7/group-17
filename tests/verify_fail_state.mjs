// tests/verify_fail_state.mjs —— 组长 Day5 校验：失败不动状态（G2、MIN、聂君羽序列）
// 运行（仓库根目录）：node tests/verify_fail_state.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { initialState, apply } from '../src/engine.js';
import { check } from '../src/check.js';

const root = new URL('..', import.meta.url);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`✅ ${name}`); }
  catch (e) { failed++; console.log(`❌ ${name}\n   ${String(e.message).split('\n')[0]}`); }
}

// 跑一条序列，返回每步 { before, r }；策略 separately
function runAll(ops, strategy) {
  let state = initialState();
  const rows = [];
  for (const op of ops) {
    const before = state;
    const r = apply(state, op, strategy);
    state = r.state;
    rows.push({ before, r });
  }
  return rows;
}
function assertFailedStep(frozen) {
  const { before, r } = frozen;
  assert.equal(r.ok, false, '应失败');
  assert.equal(r.reason, 'NO_FIT');
  assert.equal(r.metrics.result, 'NO_FIT', 'metrics.result 应为 NO_FIT');
  for (const k of ['total', 'free', 'alloc', 'used']) {
    assert.ok(same(before[k], r.state[k]), `失败后 ${k} 发生变化`);
  }
  assert.equal(check(r.state), 'OK', '失败后 check 应为 OK');
  assert.ok(same(before, r.state), '失败前后整状态应逐字段相同');
}

// 1) G2：两策略均第 7 步 NO_FIT，失败不动状态
test('G2 两策略第 7 步 NO_FIT：状态前后逐字段相同、check=OK、缺口 10', () => {
  const ops = JSON.parse(fs.readFileSync(new URL('data/ops.json', root), 'utf8'))
    .find(g => g.id === 'G2').ops;
  for (const s of ['first', 'best']) {
    const rows = runAll(ops, s);
    assertFailedStep(rows[6]);
    const st = rows[6].r.state;
    const freeTotal = st.free.reduce((t, b) => t + b.len, 0);
    const maxFree = Math.max(...st.free.map(b => b.len));
    assert.equal(freeTotal, 90);
    assert.equal(maxFree, 80);
    assert.equal(ops[6].size - maxFree, 10, '缺口应为 10');
    for (const k of [0, 1, 2, 3, 4, 5, 7, 8]) assert.equal(rows[k].r.ok, true, `${s} 第 ${k + 1} 步应成功`);
  }
});

// 2) MIN（主仓库 data/min_case.json）：A1=300, A2=100, free A1, A3=350
test('MIN 两策略第 4 步 NO_FIT：失败不动状态、缺口 50、四步同构', () => {
  const min = JSON.parse(fs.readFileSync(new URL('data/min_case.json', root), 'utf8'));
  const first = runAll(min.ops, 'first');
  const best = runAll(min.ops, 'best');
  assertFailedStep(first[3]);
  assertFailedStep(best[3]);
  const s = first[3].r.state;
  assert.ok(same(s.free, [{ start: 0, len: 300 }, { start: 400, len: 240 }]));
  const freeTotal = s.free.reduce((t, b) => t + b.len, 0);
  const maxFree = Math.max(...s.free.map(b => b.len));
  assert.equal(freeTotal, 540);
  assert.equal(maxFree, 300);
  assert.equal(min.ops[3].size - maxFree, 50, '缺口应为 50');
  // 两策略 4/4 步完全同构
  for (let k = 0; k < 4; k++) {
    assert.ok(same(first[k].r.ok, best[k].r.ok));
    assert.ok(same(first[k].r.reason, best[k].r.reason));
    assert.ok(same(first[k].r.state, best[k].r.state));
  }
});

// 3) 聂君羽文档里的另一条 4 步序列：A1=100, A2=200, free A1, A3=400
test('聂君羽序列（100/200/free A1/400）：第 4 步 NO_FIT、缺口 60、两策略同结果', () => {
  const ops = [
    { type: 'alloc', id: 'A1', size: 100 },
    { type: 'alloc', id: 'A2', size: 200 },
    { type: 'free', id: 'A1' },
    { type: 'alloc', id: 'A3', size: 400 }
  ];
  for (const s of ['first', 'best']) {
    const rows = runAll(ops, s);
    assertFailedStep(rows[3]);
    const st = rows[3].r.state;
    const freeTotal = st.free.reduce((t, b) => t + b.len, 0);
    const maxFree = Math.max(...st.free.map(b => b.len));
    assert.equal(freeTotal, 440);
    assert.equal(maxFree, 340);
    assert.equal(400 - maxFree, 60);
  }
  assert.ok(same(runAll(ops, 'first').map(x => x.r), runAll(ops, 'best').map(x => x.r)));
});

console.log(`\n结果：通过 ${passed} 项，失败 ${failed} 项`);
process.exit(failed === 0 ? 0 : 1);
