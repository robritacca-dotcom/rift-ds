/**
 * The app-shell block: the shell around an empty page, ready for its first
 * real content. Replace the empty state with yours; the shell keeps the
 * spacing. The page's own commands go in the shell's `actions`, and
 * `onSearch`, `onHelp` and `onChat` add those buttons to the top bar once
 * you have something for them to open.
 */

import { EmptyState } from 'rift-ds/components/EmptyState/EmptyState';
import { Panel } from 'rift-ds/components/Panel/Panel';
import { AppShell, PRODUCT_NAME } from '../../components/blocks/AppShell';
import styles from './page.module.css';

export default function StarterPage() {
  return (
    <AppShell activeKey="home" breadcrumb={[{ label: PRODUCT_NAME, href: '/' }, { label: 'Home' }]} title="Home">
      <Panel bordered className={styles.empty}>
        <EmptyState
          icon="dashboard_customize"
          title="Your page starts here"
          description="The shell holds the navigation, the top bar and the spacing. Put this page's content in this column."
        />
      </Panel>
    </AppShell>
  );
}
