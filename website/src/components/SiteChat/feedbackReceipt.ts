/**
 * The feedback receipt waiting to ride on the next chat request.
 *
 * A feedback card's Send stores the note through /api/feedback, which
 * answers with a signed receipt (website/src/lib/feedback-receipt.ts). The
 * card marks it here, and the site chat's context takes it once, for the one
 * request the card's "Send it" makes, so the route can tell that message
 * from the same words typed.
 */
let pending: string | null = null;

/** Holds a receipt for the next request. */
export function markFeedbackReceipt(receipt: string): void {
  pending = receipt;
}

/** The held receipt, once: the next call returns null. */
export function takeFeedbackReceipt(): string | null {
  const receipt = pending;
  pending = null;
  return receipt;
}
