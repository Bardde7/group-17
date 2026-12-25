// tests/verify_model_case.mjs —— Day9 交互3 模型给出的反例序列（M1）核验
// 运行（仓库根目录）：node tests/verify_model_case.mjs
// 结论：M1 在首次适应与最佳适应下逐步布局完全相同，第 7 步双方同时 NO_FIT（250/240/5），
//       不是“最佳适应失败、首次适应成功”的策略反例。
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { initialState, apply } from '../src/engine.js';
import { check } from '../src/check.js';

const root = new URL('..', import.meta.url);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const modelCase = JSON.parse(fs.readFileSync(new URL('data/model_case_1.json', root), 'utf8'));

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

const ff = runAll(modelCase.ops, 'first');
const bf = runAll(modelCase.ops, 'best');

assert.equal(modelCase.id, 'M1');
assert.equal(modelCase.ops.length, 7);
assert.deepEqual(modelCase.ops, [
  { type: 'alloc', id: 'A1', size: 100 },
  { type: 'alloc', id: 'A2', size: 100 },
  { type: 'alloc', id: 'A3', size: 100 },
  { type: 'free', id: 'A2' },
  { type: 'alloc', id: 'A4', size: 90 },
  { type: 'alloc', id: 'A5', size: 100 },
  { type: 'alloc', id: 'A6', size: 245 }
]);

// 1) 两策略 7 步逐字段相同，无任何分岔步
for (let k = 0; k < 7; k++) {
  assert.ok(same(ff[k].r.state, bf[k].r.state), `第 ${k + 1} 步两策略布局应相同`);
  assert.equal(ff[k].r.ok, bf[k].r.ok, `第 ${k + 1} 步成败应相同`);
  assert.equal(ff[k].r.reason, bf[k].r.reason, `第 ${k + 1} 步 reason 应相同`);
  assert.equal(ff[k].check, 'OK', `FF 第 ${k + 1} 步 check 应为 OK`);
  assert.equal(bf[k].check, 'OK', `BF 第 ${k + 1} 步 check 应为 OK`);
}

// 2) 第 1–6 步双方成功，第 7 步双方同时 NO_FIT
for (let k = 0; k < 6; k++) {
  assert.equal(ff[k].r.ok, true);
  assert.equal(bf[k].r.ok, true);
}
for (const rows of [ff, bf]) {
  const fail = rows[6];
  assert.equal(fail.r.ok, false, '第 7 步应失败');
  assert.equal(fail.r.reason, 'NO_FIT');
  assert.equal(fail.r.metrics.result, 'NO_FIT');
  assert.equal(fail.r.metrics.freeTotal, 250);
  assert.equal(fail.r.metrics.maxFree, 240);
  assert.equal(fail.r.metrics.freeBlocks, 2);
  assert.equal(modelCase.ops[6].size - fail.r.metrics.maxFree, 5, '缺口应为 5');
  assert.deepEqual(fail.r.state.free, [{ start: 190, len: 10 }, { start: 400, len: 240 }]);
  assert.ok(same(fail.before, fail.r.state), '失败前后状态应不变');
}

// 3) 第 5 步 BF 与 FF 都取 [100,200) 100 块，BF 并未选 340 大块
assert.deepEqual(ff[4].r.state.alloc.A4, { start: 100, len: 90 });
assert.deepEqual(bf[4].r.state.alloc.A4, { start: 100, len: 90 });
assert.deepEqual(ff[4].r.state.free, [{ start: 190, len: 10 }, { start: 300, len: 340 }]);
assert.deepEqual(bf[4].r.state.free, [{ start: 190, len: 10 }, { start: 300, len: 340 }]);

console.log(`模型序列 M1：FF ${ff.filter(x => x.r.ok).length}/7 成功；BF ${bf.filter(x => x.r.ok).length}/7 成功`);
console.log(`首个策略差异步：无（两策略 7 步 free/alloc/used 逐字段相同）`);
console.log(`第 7 步双方同时 ${bf[6].r.reason}：freeTotal=${bf[6].r.metrics.freeTotal}，maxFree=${bf[6].r.metrics.maxFree}，freeBlocks=${bf[6].r.metrics.freeBlocks}，缺口=${modelCase.ops[6].size - bf[6].r.metrics.maxFree}`);
console.log(`结果：M1 不是“最佳失败、首次成功”的策略反例（断言全部通过，退出码 0）`);
