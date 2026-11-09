import { useState } from 'react';
import type { Card, Suit } from '../deck';

type Params = {
    hand: Card[];
    playableCardIds: string[];
    onPlay: (cardIds: string[], suit?: Suit) => void;
};

export function useCardSelection({ hand, playableCardIds, onPlay }: Params) {
    const [selectedCardsIds, setSelectedCardsIds] = useState<string[]>([]);
    const [isPickingSuit, setIsPickingSuit] = useState(false);

    const selectedRank = hand.find((c) => c.id === selectedCardsIds[0])?.rank || null;

    const suitPickerPlace: 'card' | 'playButton' =
        hand.filter((card) => card.rank === 'ober').length > 1 ? 'playButton' : 'card';
    const pickingSuitAt = isPickingSuit ? suitPickerPlace : null;

    function clearSelection() {
        setIsPickingSuit(false);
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
        // a suit is currently being picked so no cards can be clicked
        if (pickingSuitAt !== null) {
            return false;
        }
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

        const hasMultipleCardsWithThisRank = hand.filter((c) => c.rank === card.rank).length >= 2;
        // selection already exists or will start
        if (selectedCardsIds.length || hasMultipleCardsWithThisRank) {
            setSelectedCardsIds((selectedIds) => [...selectedIds, card.id]);
            return;
        }

        if (card.rank === 'ober') {
            setSelectedCardsIds([card.id]);
            setIsPickingSuit(true);
            return;
        }

        playCards([card.id]);
    }

    function handlePlayButtonClick() {
        if (selectedRank === 'ober') {
            setIsPickingSuit(true);
        } else {
            playCards(selectedCardsIds);
        }
    }

    return {
        selectedCardsIds,
        selectedRank,
        pickingSuitAt,
        showPlayButton: selectedCardsIds.length > 0 && pickingSuitAt !== 'card',
        canBeClicked,
        handleCardClick,
        handlePlayButtonClick,
        pickSuit,
        clearSelection,
    };
}

export type CardSelection = ReturnType<typeof useCardSelection>;
