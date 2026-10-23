import { useState } from 'react';
import type { Card as CardType, Suit } from '../deck';
import { isPlayable, type Move, type PlayerView } from '../game';
import { Card } from './Card';
import { Opponent } from './Opponent';
import { SuitPicker } from './SuitPicker';

type Phase = 'playing' | 'roundOver' | 'gameOver';

function getPhase({ gameLoserId, roundLoserId }: PlayerView): Phase {
    if (gameLoserId) {
        return 'gameOver';
    }
    if (roundLoserId) {
        return 'roundOver';
    }
    return 'playing';
}

type Props = {
    playerView: PlayerView;
    onMove: (move: Move) => void;
    onNextRound: () => void;
    onNewGame: () => void;
};

export function PlayerScreen({ playerView, onMove, onNextRound, onNewGame }: Props) {
    const {
        myName,
        myHand,
        opponents,
        myId,
        playPileTop,
        currentSuit,
        currentPlayerId,
        roundLoserId,
        gameLoserId,
    } = playerView;

    const [selectedCardsIds, setSelectedCardsIds] = useState<string[]>([]);
    const [isPickingSuit, setIsPickingSuit] = useState(false);

    const phase = getPhase(playerView);
    const rankInSelectedCards = myHand.find((c) => c.id === selectedCardsIds[0])?.rank || null;
    const isMyTurn = phase === 'playing' && currentPlayerId === myId;
    const topCard = playPileTop.at(-1)!;
    const suitPickerPlace: 'card' | 'playButton' =
        myHand.filter((card) => card.rank === 'ober').length > 1 ? 'playButton' : 'card';
    const isSuitPickingOnCard = isPickingSuit && suitPickerPlace === 'card';
    const isSuitPickingOnButton = isPickingSuit && suitPickerPlace === 'playButton';

    function getLoserName(loserId: string | null) {
        return loserId === myId ? 'You' : opponents.find((o) => o.id === loserId)?.name;
    }

    function playCards(cardIds: string[], suit?: Suit) {
        setIsPickingSuit(false);
        setSelectedCardsIds([]);
        onMove({ playerId: myId, type: 'play', playedCardsIds: cardIds, chosenSuit: suit });
    }

    function drawCard() {
        setIsPickingSuit(false);
        setSelectedCardsIds([]);
        onMove({ playerId: myId, type: 'draw' });
    }

    function cancelSuitPicking() {
        setIsPickingSuit(false);
        if (isSuitPickingOnCard) {
            setSelectedCardsIds([]);
        }
    }

    function pickSuit(suit: Suit) {
        playCards(selectedCardsIds, suit);
    }

    function canBeClicked(card: CardType) {
        if (selectedCardsIds.includes(card.id)) {
            const filteredCardsIds = selectedCardsIds.filter((id) => id !== card.id);
            if (!filteredCardsIds.length) {
                return true;
            }
            const firstCard = myHand.find((c) => c.id === filteredCardsIds[0])!;
            return isPlayable(firstCard, topCard, currentSuit);
        }
        if (selectedCardsIds.length) {
            return rankInSelectedCards === card.rank;
        }
        return isPlayable(card, topCard, currentSuit);
    }

    function handleCardClick(card: CardType) {
        if (selectedCardsIds.includes(card.id)) {
            setSelectedCardsIds((selectedIds) => selectedIds.filter((id) => id !== card.id));
            return;
        }

        if (selectedCardsIds.length || myHand.filter((c) => c.rank === card.rank).length > 1) {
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
        if (rankInSelectedCards === 'ober') {
            setIsPickingSuit(true);
        } else {
            playCards(selectedCardsIds);
        }
    }

    return (
        <section>
            <header>
                <h2>{myName}</h2>
                {isMyTurn && <span>Your turn</span>}
                {phase === 'roundOver' && <span>{getLoserName(roundLoserId)} lost the round</span>}
                {phase === 'gameOver' && <span>{getLoserName(gameLoserId)} lost the game</span>}
            </header>

            <ul>
                {opponents.map((opponent) => (
                    <li key={opponent.id}>
                        <Opponent
                            opponent={opponent}
                            isCurrent={phase === 'playing' && opponent.id === currentPlayerId}
                        />
                    </li>
                ))}
            </ul>

            <div>
                <Card onClick={isMyTurn && !isPickingSuit ? drawCard : undefined} />
                <div>
                    {playPileTop.map((card) => (
                        <Card key={card.id} card={card} />
                    ))}
                </div>
                <p>Suit: {currentSuit}</p>
            </div>

            {phase === 'roundOver' && <button onClick={onNextRound}>Start next round</button>}
            {phase === 'gameOver' && <button onClick={onNewGame}>Start new game</button>}

            {/* my hand */}
            <div>
                <ul>
                    {myHand.map((card) => (
                        <li key={card.id}>
                            <Card
                                card={card}
                                onClick={
                                    isMyTurn && !isPickingSuit && canBeClicked(card)
                                        ? () => handleCardClick(card)
                                        : undefined
                                }
                            />
                            {selectedCardsIds.indexOf(card.id) !== -1 && !isSuitPickingOnCard && (
                                <span>(Selected {selectedCardsIds.indexOf(card.id) + 1})</span>
                            )}
                            {isSuitPickingOnCard && card.id === selectedCardsIds[0] && (
                                <SuitPicker onPick={pickSuit} onCancel={cancelSuitPicking} />
                            )}
                        </li>
                    ))}
                </ul>
                <div>
                    {selectedCardsIds.length > 0 && !isPickingSuit && (
                        <button onClick={handlePlayButtonClick}>
                            {rankInSelectedCards === 'ober' ? 'Pick suit' : 'Play cards'}
                        </button>
                    )}
                    {isSuitPickingOnButton && (
                        <SuitPicker onPick={pickSuit} onCancel={cancelSuitPicking} />
                    )}
                </div>
            </div>
        </section>
    );
}
