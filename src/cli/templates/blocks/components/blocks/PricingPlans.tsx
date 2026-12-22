'use client';

/**
 * The pricing page's two parts: the plans side by side under a monthly or
 * yearly choice (PricingPlans), and the table that compares what each
 * includes (PlanComparison). They hold no data. Prices are decimal strings
 * written through rift-ds/format, so a currency or a locale is one prop
 * changed. This file is yours.
 */

import { useState } from 'react';
import { Badge } from 'rift-ds/components/Badge/Badge';
import { Button } from 'rift-ds/components/Button/Button';
import { CheckIcon } from 'rift-ds/components/Checkbox/Checkbox';
import { Grid } from 'rift-ds/components/Grid/Grid';
import { Icon } from 'rift-ds/components/Icon/Icon';
import { List, ListItem } from 'rift-ds/components/List/List';
import { SegmentedControl } from 'rift-ds/components/SegmentedControl/SegmentedControl';
import { Stack } from 'rift-ds/components/Stack/Stack';
import { Stat } from 'rift-ds/components/Stat/Stat';
import { Table } from 'rift-ds/components/Table/Table';
import { Text } from 'rift-ds/components/Text/Text';
import { Widget } from 'rift-ds/components/Widget/Widget';
import { formatMoney } from 'rift-ds/format';
import styles from './PricingPlans.module.css';

export type Period = 'monthly' | 'yearly';

export interface Plan {
  id: string;
  name: string;
  summary: string;
  /** The price per seat per month in each period, as a decimal string; none for a plan sold by quote. */
  price?: Record<Period, string>;
  features: string[];
  action: string;
  /** Where the action goes: a page of yours, or a fragment of this one. */
  href: string;
  /** The plan most teams pick: it takes the badge and the primary button. */
  featured?: boolean;
}

export interface PricingPlansProps {
  plans: Plan[];
  /** The currency every price is written in, as in `USD`. */
  currency: string;
  /** The locale every price is written in. */
  locale?: string;
  defaultPeriod?: Period;
}

export function PricingPlans({ plans, currency, locale = 'en-US', defaultPeriod = 'yearly' }: PricingPlansProps) {
  const [period, setPeriod] = useState<Period>(defaultPeriod);

  return (
    <Stack gap="1000">
      <Stack align="center">
        <SegmentedControl
          aria-label="Billing period"
          segments={[
            { value: 'monthly', label: 'Monthly' },
            { value: 'yearly', label: 'Yearly' },
          ]}
          value={period}
          onValueChange={(value) => setPeriod(value as Period)}
        />
      </Stack>

      <Grid minColumnWidth="280px" gap="500" align="stretch">
        {plans.map((plan) => (
          <Widget
            key={plan.id}
            title={plan.name}
            titleAs="h2"
            action={
              plan.featured ? (
                <span className={styles.tag}>
                  <Badge label="Most popular" variant="info" />
                </span>
              ) : undefined
            }
          >
            {/* The summary, the price and the button come before the
                features, so they sit level across the cards however
                many features a plan lists. */}
            <Stack gap="500">
              <Text tone="neutral">{plan.summary}</Text>
              {plan.price ? (
                <Stat
                  size="large"
                  value={formatMoney(plan.price[period], { currency, locale, fractionDigits: 0 })}
                  label={period === 'yearly' ? 'per person each month, billed yearly' : 'per person each month'}
                />
              ) : (
                <Stat size="large" value="Custom" label="priced to fit your company" />
              )}
              <Button
                variant={plan.featured ? 'primary' : 'secondary'}
                tone={plan.featured ? 'default' : 'neutral'}
                label={plan.action}
                href={plan.href}
                className={styles.full}
              />
              <List variant="unordered" marker="check">
                {plan.features.map((feature) => (
                  <ListItem key={feature}>{feature}</ListItem>
                ))}
              </List>
            </Stack>
          </Widget>
        ))}
      </Grid>
    </Stack>
  );
}

/** One thing the plans are compared on: words, or whether each plan has it. */
export interface ComparedFeature {
  id: string;
  feature: string;
  /** Each plan's answer, by the plan's id. */
  plans: Record<string, string | boolean>;
}

/* "Included" is drawn one way on the page: the tick a plan's feature list
   wears in its card, at the same size and in the same colour. */
const yes = (
  <span className={styles.included} role="img" aria-label="Included">
    <CheckIcon className={styles.tick} />
  </span>
);
const no = <Icon name="remove" size="500" tone="neutral" label="Not included" />;

/** Every feature against every plan. */
export function PlanComparison({ plans, features }: { plans: Pick<Plan, 'id' | 'name'>[]; features: ComparedFeature[] }) {
  return (
    <Table
      columns={[
        { key: 'feature', header: 'Feature', rowHeader: true },
        ...plans.map((plan) => ({ key: plan.id, header: plan.name, align: 'center' as const })),
      ]}
      rows={features.map((row) => ({
        id: row.id,
        cells: {
          feature: row.feature,
          ...Object.fromEntries(
            plans.map(({ id }) => {
              const answer = row.plans[id] ?? false;
              return [id, typeof answer === 'string' ? answer : answer ? yes : no];
            }),
          ),
        },
      }))}
      bordered
      caption="What each plan includes"
      captionHidden
    />
  );
}
