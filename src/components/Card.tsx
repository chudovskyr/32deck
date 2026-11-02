import type { Card } from '../deck';
import styles from './Card.module.css';

type Props = { card?: Card; onClick?: () => void };

export function Card({ card, onClick }: Props) {
    return (
        <button className={styles.card} onClick={onClick} disabled={!onClick}>
            {card && `${card.rank} of ${card.suit}`}
        </button>
    );
}
