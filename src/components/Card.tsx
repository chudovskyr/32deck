import type { Card as CardType } from '../deck';
import styles from './Card.module.css';

type Props = { card?: CardType };

export function Card({ card }: Props) {
    return (
        <span className={styles.card} data-face={card ? 'up' : 'down'}>
            {card && `${card.rank} of ${card.suit}`}
        </span>
    );
}
