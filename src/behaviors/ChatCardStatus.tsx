import { Badge, type BadgeProps } from '../components/Badge/Badge';
import './chat-card.css';

/**
 * Where a settled chat card stands ("Done", "Allowed once", "Blocked"): Badge's
 * icon and words in the status colour, without its box, at the end of the
 * card's title row, where the action's icon stood while the card still asked.
 * Drawn once here for ActionCard and InterruptCard, and for any card to come,
 * so a decision reads the same on every one of them (the recipe's
 * `ds-chat-card-status`, chat-card.css). It is a mark and never a control: the
 * card's own status region says the same words to a screen reader. Internal to
 * the package.
 */
export function ChatCardStatus({ className = '', ...rest }: Pick<BadgeProps, 'variant' | 'icon' | 'label' | 'className'>) {
  return <Badge role="presentation" {...rest} className={['ds-chat-card-status', className].filter(Boolean).join(' ')} />;
}
