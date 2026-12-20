/** A client's card over its pin, the same on the map and the globe: who and where, the projects going on, and the one sum that wants chasing. What it was billed is on its pin. */

import { compareDecimal, formatMoney } from "rift-ds/format";
import { STUDIO_CURRENCY, STUDIO_LOCALE, isActiveProject } from "@/data/studio-ledger";
import type { ClientPinsProps, ClientPlace } from "./clientPins";
import styles from "./ClientMap.module.css";

const money = (value: string) => formatMoney(value, { currency: STUDIO_CURRENCY, locale: STUDIO_LOCALE });

export function ClientCard({ client, seesProjects, seesMoney }: { client: ClientPlace } & Pick<ClientPinsProps, "seesProjects" | "seesMoney">) {
  const active = client.projects.filter(isActiveProject).map((project) => project.name);
  const owes = compareDecimal(client.overdue, "0") > 0 ? `${money(client.overdue)} overdue` : compareDecimal(client.owed, "0") > 0 ? `${money(client.owed)} outstanding` : "Nothing owed";
  return (
    <span className={styles.card}>
      <span className={styles.name}>{client.name}</span>
      <span className={styles.meta}>{client.city}</span>
      {seesProjects || seesMoney ? (
        <span className={styles.facts}>
          {seesProjects ? <span>{active.length ? active.join(", ") : "No active project"}</span> : null}
          {seesMoney ? <span>{owes}</span> : null}
        </span>
      ) : null}
    </span>
  );
}
