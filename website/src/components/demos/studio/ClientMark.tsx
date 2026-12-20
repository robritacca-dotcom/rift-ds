import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { STUDIO_CLIENTS } from "@/data/studio-ledger";
import { studioLogo } from "@/lib/demos/studio/logos";
import styles from "./ClientMark.module.css";

const CLIENT_BY_NAME = new Map(STUDIO_CLIENTS.map((client) => [client.name, client.id]));

/** The fictional logo of a client by its name, as the tables hold it: one on the books by its id, one a visit added by its name. */
const clientLogo = (name: string) => studioLogo(CLIENT_BY_NAME.get(name) ?? name);

/** A client's mark: its logo in an organisation's Avatar, decorative beside the name. */
export function ClientMark({ name }: { name: string }) {
  const logo = clientLogo(name);
  return <Avatar shape="square" size="sm" src={logo} name={name} className={logo ? styles.mark : undefined} aria-hidden />;
}
