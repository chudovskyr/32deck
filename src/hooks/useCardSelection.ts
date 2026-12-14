import { useState } from 'react';
import type { Card, Rank, Suit } from '../../shared/deck';

type Params = {
    hand: Card[];
    playableCardIds: string[];
    suitChangerRank: Rank;
    isMyTurn: boolean;
    onPlay: (cardIds: string[], suit?: Suit) => void;
};

export function useCardSelection({
    hand,
    playableCardIds,
    suitChangerRank,
    isMyTurn,
    onPlay,
}: Params) {
    const [selectedCardsIds, setSelectedCardsIds] = useState<string[]>([]);

    // for timeout moves as it ends the turn without a click
    if (!isMyTurn && selectedCardsIds.length > 0) {
        setSelectedCardsIds([]);
    }

    const selectedRank = hand.find((c) => c.id === selectedCardsIds[0])?.rank || null;
    const needsSuit = selectedRank === suitChangerRank;

    function clearSelection() {
        setSelectedCardsIds([]);
    }

    function playCards(cardIds: string[], suit?: Suit) {
        clearSelection();
        onPlay(cardIds, suit);
    }

    function pickSuit(suit: Suit) {
        playCards(selectedCardsIds, suit);
    }

    function canBeClicked(card: Card) {
        if (selectedCardsIds.includes(card.id)) {
            // there's only one card in the selection so it can be deselected
            if (selectedCardsIds.length === 1) {
                return true;
            }

            const restOfTheSelection = selectedCardsIds.filter((id) => id !== card.id);
            // the card that becomes first in the rest of the selection must be playable
            return playableCardIds.includes(restOfTheSelection[0]);
        }
        if (selectedCardsIds.length) {
            return selectedRank === card.rank;
        }
        return playableCardIds.includes(card.id);
    }

    function handleCardClick(card: Card) {
        // deselect card
        if (selectedCardsIds.includes(card.id)) {
            setSelectedCardsIds((selectedIds) => selectedIds.filter((id) => id !== card.id));
            return;
        }

        setSelectedCardsIds((selectedIds) => [...selectedIds, card.id]);
    }

    function playSelected() {
        playCards(selectedCardsIds);
    }

    return {
        selectedCardsIds,
        selectedRank,
        needsSuit,
        canBeClicked,
        handleCardClick,
        playSelected,
        pickSuit,
        clearSelection,
    };
}

export type CardSelection = ReturnType<typeof useCardSelection>;
