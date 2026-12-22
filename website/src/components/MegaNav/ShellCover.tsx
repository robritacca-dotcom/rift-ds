import { Icon } from "rift-ds/components/Icon/Icon";
import s from "./ShellCover.module.css";

const ROWS = ["home", "space_dashboard", "folder", "check_circle", "inbox", "settings"];

/**
 * The Blocks showcase's cover: the app shell at card size, its sidebar beside
 * the raised page, drawn from tokens so it wears the site's theme. Decorative;
 * the card's copy carries the meaning.
 */
export function ShellCover() {
  return (
    <div className={s.canvas} aria-hidden="true">
      <div className={s.shell}>
        <div className={s.rail}>
          {ROWS.map((icon, i) => (
            <span key={icon} className={s.row} data-active={i === 1 || undefined}>
              <Icon name={icon} size="500" />
              <span className={s.line} />
            </span>
          ))}
        </div>
        <div className={s.page}>
          <div className={s.bar}>
            <span className={s.line} />
            <span className={s.dot} />
          </div>
          <div className={s.cards}>
            <span className={s.card} />
            <span className={s.card} />
          </div>
          <span className={s.panel} />
        </div>
      </div>
    </div>
  );
}
