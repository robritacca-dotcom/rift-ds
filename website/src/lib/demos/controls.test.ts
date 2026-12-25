import { describe, expect, it } from "vitest";
import { controlRequestsOf, controlsText, MAX_CONTROL_READING, sanitiseControls } from "./controls";

/* What crosses the wire about the page's controls: held to a shape and a size, never to a list, so a new control needs no change here. */
describe("the page's controls on the wire", () => {
  it("keeps a report's shape and drops what is not a control", () => {
    expect(
      sanitiseControls([
        { id: "appearance.density", label: "Density", accepts: 'compact | default ("Comfortable")', value: "compact", settable: true },
        { id: "Not An Id", label: "x" },
        "nope",
        { id: "activity.unseen", label: "Activity", accepts: "a number", value: "3", settable: "yes" },
      ]),
    ).toEqual([
      { id: "appearance.density", label: "Density", accepts: 'compact | default ("Comfortable")', value: "compact", settable: true },
      { id: "activity.unseen", label: "Activity", accepts: "a number", value: "3", settable: false },
    ]);
    expect(sanitiseControls("dark")).toBeNull();
  });

  it("caps a report's length and each field", () => {
    const many = Array.from({ length: 500 }, (_, index) => ({ id: `c.n${index}`, label: "L".repeat(400), accepts: "", value: "v".repeat(1900), settable: true }));
    const clean = sanitiseControls(many)!;
    expect(clean.length).toBe(120);
    expect(clean[0].label.length).toBe(80);
    expect(clean[0].value.length).toBe(MAX_CONTROL_READING);
  });

  it("holds an agent's requests to ids and text values", () => {
    expect(controlRequestsOf([{ control: "orders.page", value: "2" }])).toEqual({ requests: [{ control: "orders.page", value: "2" }], problems: [] });
    expect(controlRequestsOf([{ control: "../etc", value: "2" }]).problems.join(" ")).toMatch(/No control/);
    expect(controlRequestsOf([{ control: "chat.message", value: "x".repeat(501) }]).problems.join(" ")).toMatch(/up to 500/);
    expect(controlRequestsOf(undefined)).toEqual({ requests: [], problems: [] });
  });

  it("writes the controls for a model, readings marked", () => {
    expect(controlsText([{ id: "activity.unseen", label: "Activity", accepts: "a number", value: "3", settable: false }])).toBe('- activity.unseen (Activity): "3"; a reading');
  });
});
