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
        if (pickingSuitAt !== null) {
            return false;
        }
        if (selectedCardsIds.includes(card.id)) {
            const filteredCardsIds = selectedCardsIds.filter((id) => id !== card.id);
            if (!filteredCardsIds.length) {
                return true;
            }
            // the card that becomes first must still be playable
            return playableCardIds.includes(filteredCardsIds[0]);
        }
        if (selectedCardsIds.length) {
            return selectedRank === card.rank;
        }
        return playableCardIds.includes(card.id);
    }

    function handleCardClick(card: Card) {
        if (selectedCardsIds.includes(card.id)) {
            setSelectedCardsIds((selectedIds) => selectedIds.filter((id) => id !== card.id));
            return;
        }

        if (selectedCardsIds.length || hand.filter((c) => c.rank === card.rank).length > 1) {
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
