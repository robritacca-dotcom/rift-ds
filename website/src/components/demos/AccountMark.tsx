/**
 * A bank's or a card company's mark, beside its name: its own logo on a solid
 * tile of its brand colour, as its app icon draws it, so a navy or a black brand
 * still reads in dark mode. The logos are
 * Simple Icons' (CC0) and the companies' trademarks, shown only beside their
 * names, over sample data: none of them is connected.
 */
import { siAmericanexpress, siBankofamerica, siBrex, siChase, siPaypal, siSquare, siStripe, siWellsfargo, siWise } from "simple-icons";
import { Icon } from "rift-ds/components/Icon/Icon";
import { MARK_STEP, type MarkSize } from "./StorefrontMark";

/* A brand whose colour is near black takes the page's ink, so its tile turns with the mode. */
const INK = "var(--color-text-primary)";
const LOGOS: Record<string, { path: string; colour: string }> = {
  Chase: { path: siChase.path, colour: `#${siChase.hex}` },
  "Bank of America": { path: siBankofamerica.path, colour: `#${siBankofamerica.hex}` },
  "Wells Fargo": { path: siWellsfargo.path, colour: `#${siWellsfargo.hex}` },
  "American Express": { path: siAmericanexpress.path, colour: `#${siAmericanexpress.hex}` },
  Brex: { path: siBrex.path, colour: INK },
  Stripe: { path: siStripe.path, colour: `#${siStripe.hex}` },
  PayPal: { path: siPaypal.path, colour: `#${siPaypal.hex}` },
  Wise: { path: siWise.path, colour: INK },
  Square: { path: siSquare.path, colour: INK },
};

export function AccountMark({ institution, size = "row" }: { institution: string; size?: MarkSize }) {
  const logo = LOGOS[institution];
  if (!logo) return <Icon name="account_balance" tile inline accent="cobalt" size={MARK_STEP[size]} />;
  return <Icon path={logo.path} tile inline solid tileColor={logo.colour} size={MARK_STEP[size]} />;
}
