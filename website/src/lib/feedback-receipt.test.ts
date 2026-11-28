import { describe, expect, it } from "vitest";

import { buildFeedbackDraft, matchSubject } from "./feedback-draft";
import { signFeedbackReceipt, verifyFeedbackReceipt } from "./feedback-receipt";
import { isPlausibleEmail } from "./site-feedback";
import { sanitiseSiteContext, siteContextBlock } from "./site-chat-context";

describe("feedback receipt", () => {
  it("verifies a fresh receipt and says what was stored", () => {
    const now = Date.now();
    expect(verifyFeedbackReceipt(signFeedbackReceipt("request", 2, now), now)).toEqual({ kind: "request", subjects: 2 });
  });

  it("refuses a tampered, stale or made-up receipt", () => {
    const now = Date.now();
    const receipt = signFeedbackReceipt("feedback", 1, now);
    expect(verifyFeedbackReceipt(receipt.replace(".feedback.", ".request."), now)).toBeNull();
    expect(verifyFeedbackReceipt(receipt, now + 11 * 60 * 1000)).toBeNull();
    expect(verifyFeedbackReceipt("v1.0.feedback.1.abc", now)).toBeNull();
    expect(verifyFeedbackReceipt("Send it", now)).toBeNull();
  });

  it("tells the chat a note was sent only when the context carries a genuine receipt", () => {
    const sent = sanitiseSiteContext(JSON.stringify({ path: "/feedback", feedback: signFeedbackReceipt("feedback", 0) }));
    expect(siteContextBlock(sent!)).toContain("# Feedback sent");
    const typed = sanitiseSiteContext(JSON.stringify({ path: "/feedback", feedback: "v1.1.feedback.0.forged" }));
    expect(siteContextBlock(typed!)).not.toContain("# Feedback sent");
  });
});

describe("feedback draft", () => {
  it("matches subjects loosely and reports the ones it cannot", () => {
    expect(matchSubject("button")?.value).toBe("component:button");
    expect(matchSubject("Merchant sales")?.value).toBe("template:merchant-sales");
    const built = buildFeedbackDraft({ kind: "feedback", subjects: ["Button", "button", "Nonsense widget"], message: "Hi" }, "d1");
    expect("draft" in built && built.draft.subjects.map((subject) => subject.value)).toEqual(["component:button"]);
    expect("unmatched" in built && built.unmatched).toEqual(["Nonsense widget"]);
  });

  it("keeps a rating, name and email only when they are valid", () => {
    const built = buildFeedbackDraft(
      { kind: "request", subjects: [], message: "A kanban board", rating: 9, email: "not an email", name: "Sam" },
      "d2",
    );
    expect("draft" in built && built.draft).toMatchObject({ kind: "request", name: "Sam" });
    expect("draft" in built && (built.draft.rating ?? built.draft.email)).toBeFalsy();
  });

  it("refuses an empty message or an unknown kind", () => {
    expect(buildFeedbackDraft({ kind: "feedback", subjects: [], message: " " }, "d3")).toHaveProperty("error");
    expect(buildFeedbackDraft({ kind: "praise", subjects: [], message: "Hi" }, "d4")).toHaveProperty("error");
  });
});

describe("email shape", () => {
  it("accepts everyday addresses and refuses broken ones", () => {
    expect(isPlausibleEmail("first.last+tag@mail.example.co.uk")).toBe(true);
    for (const bad of ["a..b@x.com", ".a@x.com", "a.@x.com", "a@x", "a@x.c", "a@-x.com", "a b@x.com", "a@x..com"]) {
      expect(isPlausibleEmail(bad)).toBe(false);
    }
  });
});
