import type { Card as CardType } from '../../shared/deck';
import { Card } from './Card';
import styles from './PlayPile.module.css';
import type { CSSProperties } from 'react';

function getTilt(cardId: string): number {
    const sum = [...cardId].reduce((total, char) => total + char.charCodeAt(0), 0);
    return ((sum * 7) % 17) - 8;
}

type Props = { cards: CardType[] };

export function PlayPile({ cards }: Props) {
    return (
        <div className={styles.playPile}>
            {cards.map((card) => (
                <div
                    className={styles.pileCard}
                    key={card.id}
                    style={{ '--tilt': `${getTilt(card.id)}deg` } as CSSProperties}
                >
                    <Card card={card} />
                </div>
            ))}
        </div>
    );
}
