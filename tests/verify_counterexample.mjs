// tests/verify_counterexample.mjs —— Day8 对齐版：反例 C（孔晴 9 步）最佳适应失败、首次适应成功
// 运行（仓库根目录）：node tests/verify_counterexample.mjs
// 说明：反例 C 一律用孔晴 9 步序列（data/case_c.json）；原 7 步候选另存 data/case_d.json 备选，不混入本脚本。
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { initialState, apply } from '../src/engine.js';
import { pickFirst } from '../src/pick_first.js';
import { pickBest } from '../src/pick_best.js';
import { check } from '../src/check.js';
import { release } from '../src/merge.js';

const root = new URL('..', import.meta.url);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

let passed = 0;
let failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`✅ ${name}`); }
  catch (e) { failed++; console.log(`❌ ${name}\n   ${String(e.message).split('\n')[0]}`); }
}

const caseC = JSON.parse(fs.readFileSync(new URL('data/case_c.json', root), 'utf8'));

const EXPECTED_OPS = [
  { type: 'alloc', id: 'A1', size: 200 },
  { type: 'alloc', id: 'A2', size: 100 },
  { type: 'alloc', id: 'A3', size: 150 },
  { type: 'alloc', id: 'A4', size: 190 },
  { type: 'free', id: 'A1' },
  { type: 'free', id: 'A3' },
  { type: 'alloc', id: 'A5', size: 120 },
  { type: 'alloc', id: 'A6', size: 140 },
  { type: 'alloc', id: 'A7', size: 70 }
];

function runAll(ops, strategy) {
  let state = initialState();
  const rows = [];
  for (const op of ops) {
    const before = state;
    const r = apply(state, op, strategy);
    state = r.state;
    rows.push({ before, r, check: check(r.state) });
  }
  return rows;
}

const ff = runAll(caseC.ops, 'first');
const bf = runAll(caseC.ops, 'best');

// 1) 合规性
test('1) 反例序列合规：id=C、9 步≤20、A1 起编号、无非法输入', () => {
  assert.equal(caseC.id, 'C');
  assert.equal(caseC.ops.length, 9);
  assert.ok(caseC.ops.length <= 20, '应不超过 20 步');
  assert.deepEqual(caseC.ops, EXPECTED_OPS, 'case_c.json 的 ops 与孔晴 9 步序列不一致');
  const used = new Set();
  for (const op of caseC.ops) {
    assert.ok(op.type === 'alloc' || op.type === 'free', `非法 type: ${op.type}`);
    assert.match(op.id, /^A\d+$/);
    if (op.type === 'alloc') {
      assert.ok(Number.isInteger(op.size) && op.size > 0, `编号 ${op.id} 申请量非法`);
      assert.ok(!used.has(op.id), `编号重复申请: ${op.id}`);
      used.add(op.id);
    } else {
      assert.ok(used.has(op.id), `释放了不存在/未分配的编号: ${op.id}`);
    }
  }
});

test('2) 首次适应：9/9 步全部成功，无 NO_FIT，每步 check=OK', () => {
  assert.equal(ff.length, 9);
  ff.forEach((row, k) => {
    assert.equal(row.r.ok, true, `FF 第 ${k + 1} 步不应失败`);
    assert.equal(row.r.reason, 'OK');
    assert.equal(row.r.metrics.result, 'OK');
    assert.equal(row.check, 'OK');
    assert.equal(row.r.check, 'OK');
  });
});

test('3) 最佳适应：第 1–8 步成功、第 9 步 NO_FIT，每步 check=OK', () => {
  for (let k = 0; k < 8; k++) {
    assert.equal(bf[k].r.ok, true, `BF 第 ${k + 1} 步应成功`);
    assert.equal(bf[k].r.reason, 'OK');
    assert.equal(bf[k].r.metrics.result, 'OK');
    assert.equal(bf[k].check, 'OK');
  }
  const fail = bf[8];
  assert.equal(fail.r.ok, false, 'BF 第 9 步应失败');
  assert.equal(fail.r.reason, 'NO_FIT');
  assert.equal(fail.r.metrics.result, 'NO_FIT');
  assert.equal(fail.check, 'OK');
  for (const row of bf) assert.equal(row.check, 'OK', 'BF 每步 check 应为 OK');
});

test('4) BF 第 9 步失败：请求 70 ≤ freeTotal 90、maxFree 60、缺口 10、状态不变', () => {
  const fail = bf[8];
  const { before, r } = fail;
  assert.equal(caseC.ops[8].size, 70);
  assert.equal(r.metrics.freeTotal, 90);
  assert.equal(r.metrics.maxFree, 60);
  assert.equal(r.metrics.freeBlocks, 2);
  assert.ok(caseC.ops[8].size <= r.metrics.freeTotal, '请求应不超过空闲总量');
  assert.ok(caseC.ops[8].size > r.metrics.maxFree, '请求应大于最大空闲块');
  assert.equal(caseC.ops[8].size - r.metrics.maxFree, 10, '缺口应为 10');
  assert.deepEqual(r.state.free, [{ start: 140, len: 60 }, { start: 420, len: 30 }]);
  assert.deepEqual(r.state.used, ['A1', 'A2', 'A3', 'A4', 'A5', 'A6']);
  for (const k of ['total', 'free', 'alloc', 'used']) {
    assert.ok(same(before[k], r.state[k]), `失败后 ${k} 发生变化`);
  }
  assert.ok(same(before, r.state), '失败前后状态应逐字段相同');
});

test('5) 首次分岔在第 7 步：前 6 步布局相同；第 7 步 FF 取低地址大块、BF 取最小够用块', () => {
  for (let k = 0; k < 6; k++) {
    assert.ok(same(ff[k].r.state, bf[k].r.state), `第 ${k + 1} 步布局应相同`);
  }
  const s6 = ff[5].r.state;
  assert.deepEqual(s6.free, [{ start: 0, len: 200 }, { start: 300, len: 150 }]);
  assert.deepEqual(pickFirst(s6, 120), { index: 0, start: 0, len: 200 });
  assert.deepEqual(pickBest(s6, 120), { index: 1, start: 300, len: 150 });

  const f7 = ff[6], b7 = bf[6];
  assert.ok(!same(f7.r.state, b7.r.state), '第 7 步布局应首次不同');
  assert.deepEqual(f7.r.state.alloc.A5, { start: 0, len: 120 });
  assert.deepEqual(b7.r.state.alloc.A5, { start: 300, len: 120 });
  assert.deepEqual(f7.r.state.free, [{ start: 120, len: 80 }, { start: 300, len: 150 }]);
  assert.deepEqual(b7.r.state.free, [{ start: 0, len: 200 }, { start: 420, len: 30 }]);
});

test('6) 机制：第 8 步后 freeTotal 同为 90、maxFree 80 vs 60；第 9 步 FF 成功、BF 失败', () => {
  // 第 5、6 步释放均无相邻空闲块（mergeType = none）
  assert.equal(release(ff[4].before, 'A1').mergeType, 'none');
  assert.equal(release(ff[5].before, 'A3').mergeType, 'none');

  // 第 8 步：FF 用 150 块、BF 用 200 块，剩余布局不同
  assert.deepEqual(ff[7].r.state.alloc.A6, { start: 300, len: 140 });
  assert.deepEqual(ff[7].r.state.free, [{ start: 120, len: 80 }, { start: 440, len: 10 }]);
  assert.deepEqual(bf[7].r.state.alloc.A6, { start: 0, len: 140 });
  assert.deepEqual(bf[7].r.state.free, [{ start: 140, len: 60 }, { start: 420, len: 30 }]);
  assert.equal(ff[7].r.metrics.freeTotal, 90);
  assert.equal(bf[7].r.metrics.freeTotal, 90);
  assert.equal(ff[7].r.metrics.maxFree, 80);
  assert.equal(bf[7].r.metrics.maxFree, 60);
  assert.equal(ff[7].r.metrics.freeBlocks, 2);
  assert.equal(bf[7].r.metrics.freeBlocks, 2);

  // 第 9 步：FF 从 80 块分配 70 成功；BF 两块 60/30 都不足 70
  assert.deepEqual(pickFirst(ff[7].r.state, 70), { index: 0, start: 120, len: 80 });
  assert.equal(pickBest(bf[7].r.state, 70), null);
  assert.deepEqual(ff[8].r.state.alloc.A7, { start: 120, len: 70 });
  assert.deepEqual(ff[8].r.state.free, [{ start: 190, len: 10 }, { start: 440, len: 10 }]);
  assert.equal(ff[8].r.ok, true);
  assert.equal(bf[8].r.ok, false);
});

const gap = caseC.ops[8].size - bf[8].r.metrics.maxFree;
console.log(`\n反例 C：FF ${ff.filter(x => x.r.ok).length}/${ff.length} 步成功；BF 第 9 步 ${bf[8].r.reason}；freeTotal=${bf[8].r.metrics.freeTotal}，maxFree=${bf[8].r.metrics.maxFree}，缺口=${gap}`);
console.log(`结果：通过 ${passed} 项，失败 ${failed} 项`);
process.exit(failed === 0 ? 0 : 1);
