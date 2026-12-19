/** An outside agent's mark, the size of an icon: its app icon when it is one people know, else a robot. This file is yours. */
import { Icon } from 'rift-ds/components/Icon/Icon';
import { agentLogo } from 'rift-ds/app/client';
import styles from './AgentMark.module.css';

export function AgentMark({ name }: { name: string }) {
  const logo = agentLogo(name);
  return logo ? <img className={styles.logo} src={logo} alt="" /> : <Icon name="smart_toy" size="500" />;
}
