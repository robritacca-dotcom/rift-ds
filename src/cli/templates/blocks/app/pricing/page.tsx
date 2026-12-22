/**
 * The pricing block's page: a fictional product's plans in the site shell,
 * drawn by the two parts in components/blocks/PricingPlans.tsx. Replace the
 * constants below with your own.
 */

import { Heading } from 'rift-ds/components/Heading/Heading';
import { ShaderScene } from 'rift-ds/components/ShaderScene/ShaderScene';
import { Stack } from 'rift-ds/components/Stack/Stack';
import { Text } from 'rift-ds/components/Text/Text';
import { Band, MarketingShell } from '../../components/blocks/MarketingShell';
import { PlanComparison, PricingPlans, type ComparedFeature, type Plan } from '../../components/blocks/PricingPlans';

/** The currency every price is written in. */
const CURRENCY = 'USD';

const PLANS: Plan[] = [
  {
    id: 'starter',
    name: 'Starter',
    summary: 'For a small team finding its feet.',
    price: { monthly: '0', yearly: '0' },
    features: ['Up to 5 people', '3 projects', 'Community support'],
    action: 'Start free',
    href: '/sign-up',
  },
  {
    id: 'team',
    name: 'Team',
    summary: 'For a team that ships every week.',
    price: { monthly: '15', yearly: '12' },
    features: ['Unlimited people', 'Unlimited projects', 'Answers in plain words', 'Support within the hour'],
    action: 'Start free trial',
    href: '/sign-up',
    featured: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    summary: 'For a company with rules to meet.',
    features: ['Everything in Team', 'Single sign-on', 'Audit log', 'A named contact'],
    action: 'Talk to sales',
    href: '#contact-sales',
  },
];

const COMPARED: ComparedFeature[] = [
  { id: 'people', feature: 'People', plans: { starter: 'Up to 5', team: 'Unlimited', enterprise: 'Unlimited' } },
  { id: 'projects', feature: 'Projects', plans: { starter: '3', team: 'Unlimited', enterprise: 'Unlimited' } },
  { id: 'answers', feature: 'Answers in plain words', plans: { starter: false, team: true, enterprise: true } },
  { id: 'integrations', feature: 'Integrations', plans: { starter: '2', team: 'All', enterprise: 'All, plus your own' } },
  { id: 'sso', feature: 'Single sign-on', plans: { starter: false, team: false, enterprise: true } },
  { id: 'audit', feature: 'Audit log', plans: { starter: false, team: false, enterprise: true } },
  { id: 'support', feature: 'Support', plans: { starter: 'Community', team: 'Within the hour', enterprise: 'A named contact' } },
];

export default function PricingPage() {
  return (
    <MarketingShell currentHref="#pricing" backdrop={<ShaderScene scene="prism" params={{ glow: 0.7, offset: 0.25, drift: 1.8 }} passes={{ fadeTop: { on: false } }} />}>
      <Band spacing="large" aria-label="Plans">
        <Stack gap="500">
          <Heading level={1} tier="display-1" align="center" balance>
            A plan for every size of team
          </Heading>
          <Text align="center" tone="neutral">
            Start free and move up when you need to. Pay yearly and keep two months.
          </Text>
          <PricingPlans plans={PLANS} currency={CURRENCY} />
        </Stack>
      </Band>

      <Band surface="raised">
        <Stack gap="1000">
          <Heading level={2} tier="display-2">Compare the plans</Heading>
          <PlanComparison plans={PLANS} features={COMPARED} />
        </Stack>
      </Band>
    </MarketingShell>
  );
}
