// tests/merge_selftest.mjs —— merge.js 手把手自测（Node 22，零依赖）
// 运行：在 题目五-Day1_崔清剑 目录下执行   node tests/merge_selftest.mjs
// 全部通过时：最后一行显示 全部通过，退出码 0；有失败时：对应行 ❌ + 退出码 1

import assert from 'node:assert/strict';
import { release } from '../src/merge.js';

let passed = 0;
let failed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`✅ ${name}`);
  } catch (e) {
    failed++;
    console.log(`❌ ${name}\n   ${String(e.message).split('\n')[0]}`);
  }
}
const copy = s => JSON.parse(JSON.stringify(s));
const deepFreeze = o => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
};
const fmt = free => free.map(b => `[${b.start},+${b.len})`).join(' ');

// —— 复用的起始状态：G3 前 6 步（分配 A1..A5 各 100，A6=140，整块 640 用完）——
const g3Start = () => ({
  total: 640,
  free: [],
  alloc: {
    A1: { start: 0, len: 100 },
    A2: { start: 100, len: 100 },
    A3: { start: 200, len: 100 },
    A4: { start: 300, len: 100 },
    A5: { start: 400, len: 100 },
    A6: { start: 500, len: 140 },
  },
  used: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'],
});

// ① G3 第 7–11 步：三种合并各出现一次 + 两次不合并
test('G3 释放顺序：A1→none, A2→left, A5→none, A4→right, A3→both', () => {
  const expect = [
    ['A1', 'none', '[0,+100)'],
    ['A2', 'left', '[0,+200)'],
    ['A5', 'none', '[0,+200) [400,+100)'],
    ['A4', 'right', '[0,+200) [300,+200)'],
    ['A3', 'both', '[0,+500)'],
  ];
  let state = g3Start();
  for (const [id, type, freeText] of expect) {
    const before = copy(state);
    const r = release(state, id);
    assert.equal(r.ok, true, `释放 ${id} 应成功`);
    assert.equal(r.reason, 'OK');
    assert.equal(r.mergeType, type, `释放 ${id} 的合并类型`);
    assert.equal(fmt(r.state.free), freeText.trim(), `释放 ${id} 后的 free`);
    assert.equal(Object.prototype.hasOwnProperty.call(r.state.alloc, id), false, `${id} 应已从 alloc 删除`);
    assert.equal(r.state.free.reduce((t, b) => t + b.len, 0) + Object.values(r.state.alloc).reduce((t, b) => t + b.len, 0), 640, '总量应恒为 640');
    assert.notEqual(r.state, state, '应返回新的 state 对象');
    assert.deepEqual(state, before, '入参 state 不得被修改');
    state = r.state;
  }
  assert.deepEqual(state.used, g3Start().used, 'used 不变（编号不复用）');
});

// ② 重复释放：已释放的编号再释放 → DUP_FREE 且状态不变
test('重复释放 A1 → DUP_FREE，状态逐字段不变', () => {
  const state = g3Start();
  const first = release(state, 'A1');
  const before = copy(first.state);
  const again = release(first.state, 'A1');
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'DUP_FREE');
  assert.equal(again.mergeType, 'none');
  assert.deepEqual(again.state, before);
});

// ③ 从未存在的编号
test('释放不存在的编号 A99 → DUP_FREE，状态不变', () => {
  const state = g3Start();
  const before = copy(state);
  const r = release(state, 'A99');
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'DUP_FREE');
  assert.deepEqual(r.state, before);
});

// ④ 不合并：左右都隔着已分配块
test('左右都不相邻 → none，释放块原样插回并按地址排序', () => {
  const state = {
    total: 640,
    free: [{ start: 0, len: 100 }, { start: 400, len: 240 }],
    alloc: {
      A1: { start: 100, len: 100 },
      A2: { start: 200, len: 100 },
      A3: { start: 300, len: 100 },
    },
    used: ['A1', 'A2', 'A3'],
  };
  const r = release(state, 'A2');
  assert.equal(r.ok, true);
  assert.equal(r.mergeType, 'none');
  assert.equal(fmt(r.state.free), '[0,+100) [200,+100) [400,+240)');
});

// ⑤ 不原地改入参：把入参深度冻结后再调用（若原地改会直接抛 TypeError）
test('入参深度冻结后调用不报错，且返回仍是正确结果', () => {
  const state = deepFreeze(g3Start());
  const r = release(state, 'A3'); // 两侧都还占着 → none
  assert.equal(r.ok, true);
  assert.equal(r.mergeType, 'none');
  assert.equal(fmt(r.state.free), '[200,+100)');
});

// ⑥ 释放后 alloc 恰为空、free 合成整块
test('最后一个已分配块释放 → 合并成 [0,+640)', () => {
  const state = {
    total: 640,
    free: [],
    alloc: { A1: { start: 0, len: 640 } },
    used: ['A1'],
  };
  const r = release(state, 'A1');
  assert.equal(r.mergeType, 'none');
  assert.equal(fmt(r.state.free), '[0,+640)');
  assert.deepEqual(r.state.alloc, {});
});

console.log(`\n结果：通过 ${passed} 项，失败 ${failed} 项`);
process.exit(failed === 0 ? 0 : 1);
