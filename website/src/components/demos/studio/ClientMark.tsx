import { Icon } from "rift-ds/components/Icon/Icon";
import { STUDIO_CLIENTS } from "@/data/studio-ledger";
import { clientTile } from "@/lib/demos/studio/logos";
import { useTemplateDensity } from "@/components/templates/TemplateShell/useTemplateLayout";

const CLIENT_BY_NAME = new Map(STUDIO_CLIENTS.map((client) => [client.name, client.id]));

/** A client's mark by its name, as the tables hold it: the accent tile the rail lists it with (Icon's `inline` tile), sized by the screen's density, decorative beside the name. */
export function ClientMark({ name }: { name: string }) {
  const { icon, accent } = clientTile(CLIENT_BY_NAME.get(name) ?? name);
  return <Icon name={icon} tile inline accent={accent} size={useTemplateDensity() === "compact" ? "500" : "600"} />;
}
