import React from "react";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { SectionTitle } from "rift-ds/components/SectionTitle/SectionTitle";
import { PageHeader } from "rift-ds/components/PageHeader/PageHeader";
import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { Button } from "rift-ds/components/Button/Button";
import Link from "next/link";
import PageLinks from "../../../components/PageLinks/PageLinks";
import styles from "./page.module.css";
import ComponentInstallStrip from "@/components/ComponentInstallStrip/ComponentInstallStrip";

export default function PageHeaderPage() {
  return (
    <div className={styles.dsContent}>
      <PageBreadcrumb />
      <div className={`${styles.pageHeader} animate-in`}>
        <h1 className={styles.pageTitle}>Page header</h1>
        <PageLinks storybookPath="/?path=/docs/components-pageheader--docs" />
      </div>

      <div className={`${styles.introSection} animate-in animate-delay-1`}>
        <p className={styles.subDisplay}>Where you are, what this is, what you can do</p>
        <p className={styles.introBody}>
          Page header puts the breadcrumb, the page’s title and a sentence on what it is for at the top of a page, with the page’s own actions at the end of the title row. When the header is narrow the actions take the row under the text and share it, so a phone gets full-width buttons without a media query. In an app whose bar carries the trail, breadcrumbFromBar shows the breadcrumb here only when the bar is too tight to show it whole, or on a phone.
        </p>
      </div>

      <section className={styles.section}>
        <SectionTitle title="Default" />
        <div className={styles.demoSurface}>
          <PageHeader
            headingLevel={2}
            title="Projects"
            description="Everything your team is working on, with who owns it and when it is due."
            breadcrumb={[{ label: "Workspace", href: "/components" }, { label: "Projects" }]}
            linkComponent={Link}
            actions={
              <>
                <Button label="Export" variant="secondary" />
                <Button label="New project" iconLeft="add" />
              </>
            }
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="With a mark" />
        <div className={styles.demoSurface}>
          <PageHeader
            headingLevel={2}
            media={<Avatar name="Northwind" size="lg" />}
            title="Northwind"
            description="Wholesale, customer since 2024"
            actions={<Button label="Edit" variant="secondary" />}
          />
        </div>
      </section>

      <section className={styles.section}>
        <SectionTitle title="Narrow" />
        <div className={styles.demoSurface}>
          <div className={styles.narrow}>
            <PageHeader
              headingLevel={2}
              title="Members"
              description="People with access to this project."
              actions={
                <>
                  <Button label="Export" variant="secondary" />
                  <Button label="Invite" iconLeft="person_add" />
                </>
              }
            />
          </div>
        </div>
      </section>

      <ComponentInstallStrip slug="page-header" />
    </div>
  );
}
