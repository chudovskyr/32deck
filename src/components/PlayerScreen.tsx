import { type Move, type PlayerView } from '../game';
import { Card } from './Card';
import { Opponent } from './Opponent';
import { SuitPicker } from './SuitPicker';
import { useCardSelection } from '../hooks/useCardSelection';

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

    const phase = getPhase(playerView);
    const isMyTurn = phase === 'playing' && currentPlayerId === myId;

    const selection = useCardSelection({
        hand: myHand,
        topCard: playPileTop.at(-1)!,
        currentSuit,
        onPlay: (playedCardsIds, suit) => {
            onMove({ playerId: myId, type: 'play', playedCardsIds, chosenSuit: suit });
        },
    });

    function drawCard() {
        selection.clearSelection();
        onMove({ playerId: myId, type: 'draw' });
    }

    function getLoserName(loserId: string | null) {
        return loserId === myId ? 'You' : opponents.find((o) => o.id === loserId)?.name;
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
                <Card
                    onClick={isMyTurn && selection.pickingSuitAt === null ? drawCard : undefined}
                />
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
                                    isMyTurn &&
                                    selection.pickingSuitAt === null &&
                                    selection.canBeClicked(card)
                                        ? () => selection.handleCardClick(card)
                                        : undefined
                                }
                            />
                            {selection.selectedCardsIds.indexOf(card.id) !== -1 &&
                                selection.pickingSuitAt !== 'card' && (
                                    <span>
                                        (Selected {selection.selectedCardsIds.indexOf(card.id) + 1})
                                    </span>
                                )}
                            {selection.pickingSuitAt === 'card' &&
                                card.id === selection.selectedCardsIds[0] && (
                                    <SuitPicker
                                        onPick={selection.pickSuit}
                                        onCancel={selection.clearSelection}
                                    />
                                )}
                        </li>
                    ))}
                </ul>
                <div>
                    {selection.selectedCardsIds.length > 0 && selection.pickingSuitAt === null && (
                        <button onClick={selection.handlePlayButtonClick}>
                            {selection.selectedRank === 'ober' ? 'Pick suit' : 'Play cards'}
                        </button>
                    )}
                    {selection.pickingSuitAt === 'playButton' && (
                        <SuitPicker
                            onPick={selection.pickSuit}
                            onCancel={selection.clearSelection}
                        />
                    )}
                </div>
            </div>
        </section>
    );
}
