export function check(state) {
const { total, free, alloc } = state;
const blocks = Object.values(alloc)
.map(a => [a.start, a.start + a.len])
.sort((x, y) => x[0] - y[0]);
for (let i = 1; i < blocks.length; i++) {
if (blocks[i][0] < blocks[i - 1][1]) return 'OVERLAP';
}
for (const [s, e] of blocks) {
if (s < 0 || e > total) return 'OUT_OF_RANGE';
}
const sum = blocks.reduce((t, [s, e]) => t + (e - s), 0)
+ free.reduce((t, f) => t + f.len, 0);
if (sum !== total) return 'NOT_CONSERVED';
const fs = [...free].sort((a, b) => a.start - b.start);
for (let i = 1; i < fs.length; i++) {
if (fs[i - 1].start + fs[i - 1].len === fs[i].start) return 'UNMERGED';
}
return 'OK';
}
