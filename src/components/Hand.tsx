import type { Card as CardType } from '../../shared/deck';
import type { CardSelection } from '../hooks/useCardSelection';
import { InteractiveCard } from './InteractiveCard';
import styles from './Hand.module.css';
import { useState, type CSSProperties } from 'react';

type Props = {
    cards: CardType[];
    selection: CardSelection;
};

export function Hand({ cards, selection }: Props) {
    // ids of cards that just arrived so they can slide in one by one
    const [prevCards, setPrevCards] = useState(cards);
    const [newIds, setNewIds] = useState(() => cards.map((card) => card.id));
    if (cards !== prevCards) {
        const prevIds = prevCards.map((card) => card.id);
        setPrevCards(cards);
        setNewIds(cards.map((card) => card.id).filter((id) => !prevIds.includes(id)));
    }

    return (
        <ul className={styles.hand} style={{ '--n': cards.length } as CSSProperties}>
            {cards.map((card, index) => {
                const selectedIndex = selection.selectedCardsIds.indexOf(card.id);
                return (
                    <li
                        key={card.id}
                        className={styles.cardSlot}
                        style={
                            {
                                '--i': index,
                                '--new-order': Math.max(newIds.indexOf(card.id), 0),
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
