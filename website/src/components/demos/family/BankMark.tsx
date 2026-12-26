/**
 * A bank's mark on its tile, as the table, the panel and the connect flow show
 * where an account is held. The Canadian banks wear their own marks, as a real
 * provider shown as data does (agent-ready.md, The demo's screens, rule 6):
 * each is its owner's trademark, used only to name the bank, and every account
 * shown at one is invented. Rift, the family's own bank and this app, wears Rift's mark.
 *
 * The marks were cropped to their ink and balanced to one optical size
 * (fit.json: the tile's colour and the mark's share of it).
 */
import type { CSSProperties } from "react";
import BrandMark from "@/components/BrandMark/BrandMark";
import { INSTITUTIONS, type InstitutionId } from "@/data/family-ledger";
import FIT from "./banks/fit.json";
import bmo from "./banks/bmo.png";
import cibc from "./banks/cibc.png";
import desjardins from "./banks/desjardins.png";
import eqbank from "./banks/eqbank.png";
import nbc from "./banks/nbc.png";
import rbc from "./banks/rbc.png";
import scotiabank from "./banks/scotiabank.png";
import tangerine from "./banks/tangerine.png";
import td from "./banks/td.png";
import wealthsimple from "./banks/wealthsimple.png";
import styles from "./family.module.css";

const MARKS: Record<Exclude<InstitutionId, "hearth">, { src: string }> = { bmo, cibc, desjardins, eqbank, nbc, rbc, scotiabank, tangerine, td, wealthsimple };

/** The bank an account's "Held at" names, by that name. */
export const bankNamed = (name: string) => (Object.keys(INSTITUTIONS) as InstitutionId[]).find((id) => INSTITUTIONS[id].name === name) ?? "hearth";

export function BankMark({ id, size = "row" }: { id: InstitutionId; /** `row` beside a name in a table, `title` beside a heading or on a choice, `inline` in a field or a menu row. */ size?: "row" | "title" | "inline" }) {
  const tile = `${styles.bank} ${size === "title" ? styles.bankTitle : size === "inline" ? styles.bankInline : ""}`;
  if (id === "hearth")
    return (
      <span className={tile} aria-hidden="true">
        <BrandMark />
      </span>
    );
  const fit = (FIT as Record<string, { bg: string; w: number; h: number }>)[id];
  return (
    <span className={tile} style={{ "--bank-fill": fit.bg } as CSSProperties} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={MARKS[id].src} alt="" style={{ inlineSize: `${fit.w}%`, blockSize: `${fit.h}%` }} />
    </span>
  );
}
