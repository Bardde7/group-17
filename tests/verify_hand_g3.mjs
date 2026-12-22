// tests/verify_hand_g3.mjs —— 手推表 G3 对账：手推期望值 逐格 对比 trace/G3_first.json
// 手推期望写死在 HAND 里（来源 hand/人工推演表_崔清剑.md），不调用引擎，纯对账。
// 运行（仓库根目录）：node tests/verify_hand_g3.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';

const root = new URL('..', import.meta.url);
const trace = JSON.parse(fs.readFileSync(new URL('trace/G3_first.json', root), 'utf8'));
const traceB = JSON.parse(fs.readFileSync(new URL('trace/G3_best.json', root), 'utf8'));

const addr = b => `[${b.start},${b.start + b.len})`;
const fmtFree = free => free.map(addr).join(' ');
const fmtAlloc = alloc => Object.entries(alloc).sort().map(([id, b]) => `${id}${addr(b)}`).join(' ');

// 手推：每步 期望 free 地址区间、alloc 摘要、freeTotal、maxFree、freeBlocks、释放合并类型
const HAND = [
  { free: '[100,640)', alloc: 'A1[0,100)', ft: 540, mf: 540, fb: 1 },
  { free: '[200,640)', alloc: 'A1[0,100) A2[100,200)', ft: 440, mf: 440, fb: 1 },
  { free: '[300,640)', alloc: 'A1[0,100) A2[100,200) A3[200,300)', ft: 340, mf: 340, fb: 1 },
  { free: '[400,640)', alloc: 'A1[0,100) A2[100,200) A3[200,300) A4[300,400)', ft: 240, mf: 240, fb: 1 },
  { free: '[500,640)', alloc: 'A1[0,100) A2[100,200) A3[200,300) A4[300,400) A5[400,500)', ft: 140, mf: 140, fb: 1 },
  { free: '', alloc: 'A1[0,100) A2[100,200) A3[200,300) A4[300,400) A5[400,500) A6[500,640)', ft: 0, mf: 0, fb: 0 },
  { free: '[0,100)', alloc: 'A2[100,200) A3[200,300) A4[300,400) A5[400,500) A6[500,640)', ft: 100, mf: 100, fb: 1 },
  { free: '[0,200)', alloc: 'A3[200,300) A4[300,400) A5[400,500) A6[500,640)', ft: 200, mf: 200, fb: 1 },
  { free: '[0,200) [400,500)', alloc: 'A3[200,300) A4[300,400) A6[500,640)', ft: 300, mf: 200, fb: 2 },
  { free: '[0,200) [300,500)', alloc: 'A3[200,300) A6[500,640)', ft: 400, mf: 200, fb: 2 },
  { free: '[0,500)', alloc: 'A6[500,640)', ft: 500, mf: 500, fb: 1 }
];
const MERGE = ['-', '-', '-', '-', '-', '-', 'none', 'left', 'none', 'right', 'both'];

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`✅ ${name}`); }
  catch (e) { failed++; console.log(`❌ ${name}\n   ${String(e.message).split('\n')[0]}`); }
}

test('G3 共 11 步（≤20）', () => {
  assert.equal(HAND.length, 11);
  assert.equal(trace.steps.length, 11);
});

for (let k = 0; k < 11; k++) {
  const h = HAND[k], st = trace.steps[k];
  test(`第 ${k + 1} 步：手推 free/alloc/指标 与轨迹一致（${MERGE[k]}）`, () => {
    assert.equal(st.i, k + 1);
    assert.equal(st.ok, true, '应成功');
    assert.equal(st.reason, 'OK');
    assert.equal(fmtFree(st.free), h.free, 'free 块表');
    assert.equal(fmtAlloc(st.alloc), h.alloc, 'alloc 表');
    assert.equal(st.metrics.freeTotal, h.ft, 'freeTotal');
    assert.equal(st.metrics.maxFree, h.mf, 'maxFree');
    assert.equal(st.metrics.freeBlocks, h.fb, 'freeBlocks');
    assert.equal(st.metrics.result, 'OK');
    // 守恒（步骤自身检查）
    const total = st.free.reduce((t, b) => t + b.len, 0) + Object.values(st.alloc).reduce((t, b) => t + b.len, 0);
    assert.equal(total, 640, '守恒 Σalloc+Σfree=640');
  });
}

test('释放步的合并类型：8 仅左 / 10 仅右 / 11 两侧；7、9 不合并', () => {
  const expect = { 7: 'none', 8: 'left', 9: 'none', 10: 'right', 11: 'both' };
  for (const [step, type] of Object.entries(expect)) {
    const before = trace.steps[step - 2].free; // 上一步的 free
    const after = trace.steps[step - 1].free;
    assert.ok(after.length <= before.length + 1 - (type === 'both' ? 2 : type === 'none' ? 0 : 1), `step${step} 块数变化符合 ${type}`);
    // 不变量：相邻空闲不得相接
    for (let i = 1; i < after.length; i++) assert.ok(after[i - 1].start + after[i - 1].len < after[i].start, `step${step} 相邻空闲未合并`);
  }
});

test('G3 两策略 steps 逐字相同（两策略同构）', () => {
  assert.ok(JSON.stringify(trace.steps) === JSON.stringify(traceB.steps));
});

console.log(`\n结果：通过 ${passed} 项，失败 ${failed} 项`);
process.exit(failed === 0 ? 0 : 1);
