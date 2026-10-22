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

    const [pickingOberId, setPickingOberId] = useState<string | null>(null);

    const phase = getPhase(playerView);
    const isMyTurn = phase === 'playing' && currentPlayerId === myId;
    const isPickingSuit = pickingOberId !== null;
    const topCard = playPileTop.at(-1)!;

    function getLoserName(loserId: string | null) {
        return loserId === myId ? 'You' : opponents.find((o) => o.id === loserId)?.name;
    }

    function playCard(cardId: string, suit?: Suit) {
        onMove({ playerId: myId, type: 'play', playedCardsIds: [cardId], chosenSuit: suit });
    }

    function drawCard() {
        onMove({ playerId: myId, type: 'draw' });
    }

    function cancelSuitPicking() {
        setPickingOberId(null);
    }

    function pickSuit(suit: Suit) {
        playCard(pickingOberId!, suit);
        setPickingOberId(null);
    }

    function handleCardClick(card: CardType) {
        if (card.rank === 'ober') {
            setPickingOberId(card.id);
            return;
        }
        playCard(card.id);
    }

    return (
        <section>
            <header>
                <h2>{myName}</h2>
                {phase === 'playing' && currentPlayerId === myId && <span>Your turn</span>}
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
            <ul>
                {myHand.map((card) => (
                    <li key={card.id}>
                        <Card
                            card={card}
                            onClick={
                                isMyTurn && !isPickingSuit && isPlayable(card, topCard, currentSuit)
                                    ? () => handleCardClick(card)
                                    : undefined
                            }
                        />
                        {isMyTurn && pickingOberId === card.id && (
                            <SuitPicker onPick={pickSuit} onCancel={cancelSuitPicking} />
                        )}
                    </li>
                ))}
            </ul>
        </section>
    );
}
