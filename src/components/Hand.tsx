import type { Card as CardType } from '../../shared/deck';
import type { CardSelection } from '../hooks/useCardSelection';
import { InteractiveCard } from './InteractiveCard';
import { useNewIds } from '../hooks/useNewIds';
import styles from './Hand.module.css';
import type { CSSProperties } from 'react';

type Props = {
    cards: CardType[];
    selection: CardSelection;
};

export function Hand({ cards, selection }: Props) {
    const newIds = useNewIds(cards);

    return (
        <ul className={styles.hand} style={{ '--card-count': cards.length } as CSSProperties}>
            {cards.map((card, index) => {
                const selectedIndex = selection.selectedCardsIds.indexOf(card.id);
                return (
                    <li
                        key={card.id}
                        className={styles.cardSlot}
                        style={
                            {
                                '--card-index': index,
                                '--arrival-order': Math.max(newIds.indexOf(card.id), 0),
                            } as CSSProperties
                        }
                    >
                        <InteractiveCard
                            card={card}
                            selectedOrder={selectedIndex !== -1 ? selectedIndex + 1 : undefined}
                            showOrder={selection.selectedCardsIds.length > 1}
                            onClick={
                                selection.canBeClicked(card)
                                    ? () => selection.handleCardClick(card)
                                    : undefined
                            }
                        />
                    </li>
                );
            })}
        </ul>
    );
}
