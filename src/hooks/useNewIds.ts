import { useState } from 'react';
import type { Card } from '../../shared/deck';

// ids of cards that just arrived, in order, so they can animate in one by one
export function useNewIds(cards: Card[]) {
    const [prevCards, setPrevCards] = useState(cards);
    const [newIds, setNewIds] = useState(() => cards.map((card) => card.id));
    if (cards !== prevCards) {
        const prevIds = prevCards.map((card) => card.id);
        setPrevCards(cards);
        setNewIds(cards.map((card) => card.id).filter((id) => !prevIds.includes(id)));
    }
    return newIds;
}
