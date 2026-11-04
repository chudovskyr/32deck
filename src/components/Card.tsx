import type { Card as CardType } from '../deck';
import styles from './Card.module.css';

type Props = { card?: CardType };

export function Card({ card }: Props) {
    return (
        <span className={styles.card} data-face={card ? 'up' : 'down'}>
            {card && (
                <>
                    <span className={styles.corner} aria-hidden="true">
                        <span>{card.rank.length > 2 ? card.rank[0].toUpperCase() : card.rank}</span>
                        <span>{card.suit}</span>
                    </span>
                    <span className={styles.name}>
                        {card.rank} of {card.suit}
                    </span>
                </>
            )}
        </span>
    );
}
