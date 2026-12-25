import { describe, expect, it } from "vitest";
import type { ChangeEvent } from "@/lib/order-actions";
import { UNDO_WINDOW_MS, riftLog, undoableChanges } from "./rift-log";

const NOW = 1_800_000_000_000;
const change = (id: string, ids: string[], more: Partial<Extract<ChangeEvent, { kind: "change" }>> = {}): ChangeEvent => ({ kind: "change", id, action: "fulfil", ids, source: "chat", at: NOW - 1000, ...more });
const undo = (of: string): ChangeEvent => ({ kind: "undo", id: `undo-${of}`, change: of, source: "bar", at: NOW - 500 });
const open = (...events: ChangeEvent[]) => [...undoableChanges(events, NOW)].sort();

describe("undoableChanges", () => {
  it("offers a fresh change, and one on other records beside it", () => {
    expect(open(change("a", ["1"]), change("b", ["2"]))).toEqual(["a", "b"]);
  });
  it("drops a change something newer has overtaken, until that is undone", () => {
    expect(open(change("a", ["1", "2"]), change("b", ["2"]))).toEqual(["b"]);
    expect(open(change("a", ["1", "2"]), change("b", ["2"]), undo("b"))).toEqual(["a"]);
  });
  it("drops a change more than a day old, and one already undone", () => {
    expect(open(change("a", ["1"], { at: NOW - UNDO_WINDOW_MS }))).toEqual([]);
    expect(open(change("a", ["1"]), undo("a"))).toEqual([]);
  });
  it("takes a sequence as one, whose own steps never overtake it", () => {
    expect(open(change("a", ["1"], { group: "g" }), change("b", ["1"], { group: "g" }))).toEqual(["g"]);
    expect(open(change("a", ["1"], { group: "g" }), change("b", ["2"], { group: "g" }), change("c", ["1"]))).toEqual(["c"]);
    expect(open(change("a", ["1"], { group: "g" }), change("b", ["1"], { group: "g" }), undo("g"))).toEqual([]);
  });
});

describe("riftLog", () => {
  it("logs changes made in one go as one line that tells each step", () => {
    const [line, ...rest] = riftLog([change("a", ["ORD-1000201"], { group: "g", action: "refund" }), change("b", ["ORD-1000013"], { group: "g" })]);
    expect(rest).toEqual([]);
    expect(line.id).toBe("g");
    expect(line.steps).toHaveLength(2);
    expect(line.steps![0].title).toMatch(/refund/i);
  });
  it("gives a single change no steps", () => {
    expect(riftLog([change("solo", ["ORD-1000201"], { action: "refund" })])[0].steps).toBeUndefined();
  });
});
