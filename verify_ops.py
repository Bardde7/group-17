"""题目五 三组输入序列的独立校验（首次适应 / 最佳适应）。"""
from __future__ import annotations

import copy
import json
from pathlib import Path

TOTAL = 640
OPS_PATH = Path(__file__).parent / "data" / "ops.json"
REPORT_PATH = Path(__file__).parent / "_verify_report.txt"


def initial_state(total: int = TOTAL) -> dict:
    return {"total": total, "free": [{"start": 0, "len": total}], "alloc": {}}


def sorted_free(state: dict) -> list[dict]:
    return sorted(state["free"], key=lambda b: b["start"])


def check(state: dict) -> list[str]:
    errors: list[str] = []
    blocks = [b for b in state["free"]]
    # 空闲块本身不得越界或重叠
    for b in blocks:
        if b["len"] <= 0 or b["start"] < 0 or b["start"] + b["len"] > state["total"]:
            errors.append(f"BAD_FREE_BLOCK {b}")
    for a, b in zip(sorted_free(state), sorted_free(state)[1:]):
        if a["start"] + a["len"] > b["start"]:
            errors.append(f"FREE_OVERLAP {a} {b}")
        elif a["start"] + a["len"] == b["start"]:
            errors.append(f"UNMERGED {a} {b}")
    # 已分配区落在范围内且两两不重叠
    allocs = [(i, v) for i, v in state["alloc"].items()]
    for i, v in allocs:
        if v["len"] <= 0 or v["start"] < 0 or v["start"] + v["len"] > state["total"]:
            errors.append(f"BAD_ALLOC {i} {v}")
    for x in range(len(allocs)):
        for y in range(x + 1, len(allocs)):
            i, a = allocs[x]
            j, b = allocs[y]
            if max(a["start"], b["start"]) < min(a["start"] + a["len"], b["start"] + b["len"]):
                errors.append(f"ALLOC_OVERLAP {i} {j}")
    # 空闲与已分配也不得重叠
    for i, a in allocs:
        for b in blocks:
            if max(a["start"], b["start"]) < min(a["start"] + a["len"], b["start"] + b["len"]):
                errors.append(f"ALLOC_FREE_OVERLAP {i} {b}")
    used = sum(v["len"] for v in state["alloc"].values()) + sum(b["len"] for b in blocks)
    if used != state["total"]:
        errors.append(f"NOT_CONSERVED {used} != {state['total']}")
    return errors


def metrics(state: dict) -> dict:
    frees = state["free"]
    return {
        "freeTotal": sum(b["len"] for b in frees),
        "maxFree": max((b["len"] for b in frees), default=0),
        "freeBlocks": len(frees),
    }


def pick(state: dict, size: int, strategy: str) -> dict | None:
    free = sorted_free(state)
    if strategy == "first":
        for b in free:
            if b["len"] >= size:
                return b
    elif strategy == "best":
        candidates = [b for b in free if b["len"] >= size]
        if candidates:
            return min(candidates, key=lambda b: (b["len"], b["start"]))
    else:
        raise ValueError(strategy)
    return None


def merge_type_for_release(state: dict, start: int, length: int) -> tuple[str, int]:
    """在 op 前判断释放区左右邻居的合并类型。返回 (类型, 合并后长度)。"""
    free = sorted_free(state)
    left = next((b for b in free if b["start"] + b["len"] == start), None)
    right = next((b for b in free if start + length == b["start"]), None)
    if left and right:
        return "both", left["len"] + length + right["len"]
    if left:
        return "left", left["len"] + length
    if right:
        return "right", length + right["len"]
    return "none", length


def apply(state: dict, op: dict, strategy: str) -> tuple[dict, bool, str, str]:
    """返回 (新状态, ok, reason, merge_type)。失败时状态不变。"""
    st = copy.deepcopy(state)
    if op.get("type") == "alloc":
        size = op.get("size")
        oid = op.get("id")
        if not isinstance(size, int) or isinstance(size, bool) or size <= 0:
            return st, False, "BAD_SIZE", "none"
        if not oid or oid in st["alloc"]:
            return st, False, "DUP_ID", "none"
        block = pick(st, size, strategy)
        if block is None:
            return st, False, "NO_FIT", "none"
        st["free"].remove(block)
        if block["len"] > size:
            st["free"].append({"start": block["start"] + size, "len": block["len"] - size})
        st["alloc"][oid] = {"start": block["start"], "len": size}
        st["free"] = sorted_free(st)
        return st, True, "OK", "none"
    if op.get("type") == "free":
        oid = op.get("id")
        if oid not in st["alloc"]:
            return st, False, "DUP_FREE", "none"
        alloc = st["alloc"].pop(oid)
        mtype, _ = merge_type_for_release(st, alloc["start"], alloc["len"])
        start, length = alloc["start"], alloc["len"]
        # 与左侧相邻空闲块合并
        left = next((b for b in st["free"] if b["start"] + b["len"] == start), None)
        if left:
            start = left["start"]
            length += left["len"]
            st["free"].remove(left)
        # 与右侧相邻空闲块合并
        right = next((b for b in st["free"] if start + length == b["start"]), None)
        if right:
            length += right["len"]
            st["free"].remove(right)
        st["free"].append({"start": start, "len": length})
        st["free"] = sorted_free(st)
        return st, True, "OK", mtype
    return st, False, "BAD_OP", "none"


def run_group(group: dict) -> dict:
    out = {"id": group["id"], "name": group.get("name", group["id"]), "strategies": {}}
    for strategy in ("first", "best"):
        st = initial_state()
        steps = []
        merges: list[tuple[int, str]] = []
        for idx, op in enumerate(group["ops"], 1):
            before = copy.deepcopy(st)
            st, ok, reason, mtype = apply(st, op, strategy)
            after_state = copy.deepcopy(st)
            errs = check(after_state)
            if mtype != "none":
                merges.append((idx, mtype))
            steps.append(
                {
                    "i": idx,
                    "op": op,
                    "ok": ok,
                    "reason": reason,
                    "merge": mtype,
                    "free": after_state["free"],
                    "alloc": after_state["alloc"],
                    "metrics": metrics(after_state),
                    "unchanged": after_state == before,
                    "errors": errs,
                }
            )
            if errs:
                raise SystemExit(f"{group['id']} / {strategy} 第 {idx} 步不变量失败: {errs}")
            if not ok and after_state != before:
                raise SystemExit(f"{group['id']} / {strategy} 第 {idx} 步失败但状态改变")
        out["strategies"][strategy] = {"steps": steps, "merges": merges, "final": st}
    return out


def main() -> None:
    data = json.loads(OPS_PATH.read_text(encoding="utf-8"))
    if isinstance(data, dict):
        assert data.get("total", TOTAL) == TOTAL, data.get("total")
        groups = data.get("groups", [])
    else:
        groups = data
    lines: list[str] = []
    group_names = {"G1": "常规对照", "G2": "碎片致失败", "G3": "覆盖三种合并"}
    for group in groups:
        result = run_group(group)
        name = group_names.get(group["id"], group.get("name", group["id"]))
        lines.append("=" * 24 + f" {group['id']} / {name} " + "=" * 24)
        first_steps = result["strategies"]["first"]["steps"]
        best_steps = result["strategies"]["best"]["steps"]
        alloc_ids = [op["id"] for op in group["ops"] if op["type"] == "alloc"]
        free_ids = [op["id"] for op in group["ops"] if op["type"] == "free"]
        unique_ok = len(alloc_ids) == len(set(alloc_ids))
        refs_ok = all(fid in alloc_ids for fid in free_ids)
        lines.append(
            f"步数: {len(first_steps)}; 申请编号唯一: {unique_ok}; 释放引用均为已声明编号: {refs_ok}"
        )
        for idx, (a, b) in enumerate(zip(first_steps, best_steps), 1):
            same = a["free"] == b["free"] and a["alloc"] == b["alloc"]
            lines.append(
                f"第 {idx:02d} 步 {a['op']}: first_ok={a['ok']} best_ok={b['ok']} "
                f"layout_same={same} FF_merge={a['merge']} BF_merge={b['merge']}"
            )
            if a["ok"] != b["ok"]:
                lines.append(f"  !! 结果不同: first={a['reason']} best={b['reason']}")
            if not same:
                lines.append(f"  FF free={a['free']} alloc={a['alloc']}")
                lines.append(f"  BF free={b['free']} alloc={b['alloc']}")
        # 第一个布局差异步
        diff_steps = [
            idx
            for idx, (a, b) in enumerate(zip(first_steps, best_steps), 1)
            if a["free"] != b["free"] or a["alloc"] != b["alloc"]
        ]
        lines.append(f"首个布局差异步: {diff_steps[0] if diff_steps else '无'}")
        # 失败汇总
        failures = [
            (idx, s["reason"], s["metrics"])
            for idx, s in enumerate(first_steps, 1)
            if not s["ok"]
        ]
        lines.append(f"FF 失败步: {failures}")
        failures_b = [
            (idx, s["reason"], s["metrics"])
            for idx, s in enumerate(best_steps, 1)
            if not s["ok"]
        ]
        lines.append(f"BF 失败步: {failures_b}")
        # 合并统计
        for strategy in ("first", "best"):
            lines.append(f"{strategy} 合并步: {result['strategies'][strategy]['merges']}")
        # 专项断言
        if group["id"] == "G2":
            for strategy in ("first", "best"):
                step = result["strategies"][strategy]["steps"][6]  # A6 是第 7 步
                assert not step["ok"] and step["reason"] == "NO_FIT"
                assert step["metrics"]["freeTotal"] >= 90 > step["metrics"]["maxFree"]
            lines.append("碎片失败断言通过: 第 7 步 freeTotal=90, maxFree=80, 申请=90")
        if group["id"] == "G3":
            for strategy in ("first", "best"):
                mtypes = [m for _, m in result["strategies"][strategy]["merges"]]
                assert sorted(mtypes) == ["both", "left", "right"], mtypes
            lines.append("三种合并断言通过: 仅左 / 仅右 / 两侧 各一次")
        if group["id"] == "G1":
            assert diff_steps and diff_steps[0] == 7, diff_steps
            lines.append("策略差异断言通过: 第 7 步开始出现布局差异")
        lines.append("")
    report = "\n".join(lines)
    REPORT_PATH.write_text(report, encoding="utf-8")
    print(report)


if __name__ == "__main__":
    main()
