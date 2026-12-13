import type { Card as CardType } from '../../shared/deck';
import { Card } from './Card';
import { useNewIds } from '../hooks/useNewIds';
import styles from './PlayPile.module.css';
import type { CSSProperties, ReactNode } from 'react';

function getTilt(cardId: string): number {
    const sum = [...cardId].reduce((total, char) => total + char.charCodeAt(0), 0);
    return ((sum * 7) % 17) - 8;
}

type Props = {
    cards: CardType[];
    badge?: ReactNode;
};

export function PlayPile({ cards, badge }: Props) {
    const newIds = useNewIds(cards);

    return (
        <div className={styles.playPile}>
            {cards.map((card, i) => (
                <div
                    className={styles.pileCard}
                    key={card.id}
                    style={
                        {
                            '--suit-color': `var(--color-${card.suit})`,
                            '--tilt': `${getTilt(card.id)}deg`,
                            '--arrival-order': Math.max(newIds.indexOf(card.id), 0),
                        } as CSSProperties
                    }
                >
                    <Card card={card} />
                    {i === cards.length - 1 && badge}
                </div>
            ))}
        </div>
    );
}
