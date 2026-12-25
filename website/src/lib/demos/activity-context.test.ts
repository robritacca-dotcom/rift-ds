import { describe, expect, it } from "vitest";
import { MAX_ACTIVITY, activityText, sanitiseActivity, undoStop, type ActivityLine } from "./activity-context";

const line = (id: string, more: Partial<ActivityLine> = {}): ActivityLine => ({ id, title: `Line ${id}`, who: "Claude", minutesAgo: 5, state: "stands", ids: ["ORD-1019956"], undo: "yes", ...more });

describe("sanitiseActivity", () => {
  it("is null for a page that sends none, and empty for a list with nothing on it", () => {
    expect(sanitiseActivity(undefined)).toBeNull();
    expect(sanitiseActivity([])).toEqual([]);
  });
  it("keeps a good line whole and drops what is not one", () => {
    const good = line("a", { steps: ["One", "Two"], open: true });
    expect(sanitiseActivity([good, null, "x", line("bad id!"), { ...line("b"), state: "approved" }, { ...line("c"), title: "" }])).toEqual([good]);
  });
  it("holds the words to one line and a size, and the list to its cap", () => {
    const [long] = sanitiseActivity([line("a", { title: `x\n\n${"y".repeat(500)}`, minutesAgo: -4 })])!;
    expect(long.title).toHaveLength(160);
    expect(long.title).not.toContain("\n");
    expect(long.minutesAgo).toBe(0);
    expect(sanitiseActivity(Array.from({ length: 90 }, (_, at) => line(`l${at}`)))).toHaveLength(MAX_ACTIVITY + 1);
  });
});

describe("activityText", () => {
  it("says what waits apart from what is closed, and why a closed one changed nothing", () => {
    const text = activityText([line("a", { state: "waiting" }), line("b", { state: "expired", minutesAgo: 119 }), line("c", { state: "not-allowed" })]);
    expect(text).toContain("Needs you (1)");
    expect(text).toMatch(/Line b.*1 hour ago.*nobody answered/);
    expect(text).toMatch(/Line c.*did not allow/);
  });
  it("names the open line as this", () => {
    expect(activityText([line("a", { open: true })])).toMatch(/open beside the page: \[a\]/);
    expect(activityText([line("a")])).not.toContain("open beside the page");
  });
});

describe("undoStop", () => {
  const later = line("b");
  const first = line("a", { undo: "changed-since", after: ["b"] });
  it("lets a change the page would undo go, and one it was told nothing of", () => {
    expect(undoStop([later], "b")).toBeNull();
    expect(undoStop([], "b")).toBeNull();
    expect(undoStop(null, "b")).toBeNull();
  });
  it("stops one too old, and one overtaken until the later is undone in the same reply", () => {
    expect(undoStop([line("a", { undo: "too-old" })], "a")).toMatch(/over a day ago/);
    expect(undoStop([later, first], "a")).toMatch(/Line b/);
    expect(undoStop([later, first], "a", ["b"])).toBeNull();
  });
});
