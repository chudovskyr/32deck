import { useState } from 'react';
import type { Card, Suit } from '../deck';
import { isPlayable, type Pending } from '../engine';

type Params = {
    hand: Card[];
    topCard: Card;
    currentSuit: Suit;
    onPlay: (cardIds: string[], suit?: Suit) => void;
    pending: Pending;
};

export function useCardSelection({ hand, topCard, currentSuit, onPlay, pending }: Params) {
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
            const firstCard = hand.find((c) => c.id === filteredCardsIds[0])!;
            return isPlayable({ card: firstCard, topCard, currentSuit, pending });
        }
        if (selectedCardsIds.length) {
            return selectedRank === card.rank;
        }
        return isPlayable({ card, topCard, currentSuit, pending });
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
        canBeClicked,
        handleCardClick,
        handlePlayButtonClick,
        pickSuit,
        clearSelection,
    };
}

export type CardSelection = ReturnType<typeof useCardSelection>;
