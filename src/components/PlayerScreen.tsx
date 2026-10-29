import { type Move, type PlayerView, type Pending } from '../game';
import { Card } from './Card';
import { Hand } from './Hand';
import { Opponent } from './Opponent';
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

function getPendingText(pending: Pending | null, phase: Phase, isMyTurn: boolean): string | null {
    if (!pending || phase !== 'playing') {
        return null;
    }

    if (isMyTurn) {
        if (pending.type === 'skips') {
            return 'Play ace or skip';
        }
        return `Play 7 or draw ${pending.count} cards`;
    }

    return `Pending ${pending.type}: ${pending.count}`;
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
        playableCardIds,
        canDraw,
        canSkip,
        pending,
    } = playerView;

    const phase = getPhase(playerView);
    const isMyTurn = phase === 'playing' && currentPlayerId === myId;
    const pendingText = getPendingText(pending, phase, isMyTurn);

    const selection = useCardSelection({
        hand: myHand,
        playableCardIds,
        onPlay: (playedCardsIds, suit) => {
            onMove({ playerId: myId, type: 'play', playedCardsIds, chosenSuit: suit });
        },
    });

    function drawCard() {
        selection.clearSelection();
        onMove({ playerId: myId, type: 'draw' });
    }

    function skipTurn() {
        selection.clearSelection();
        onMove({ playerId: myId, type: 'skip' });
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
                    onClick={canDraw && selection.pickingSuitAt === null ? drawCard : undefined}
                />
                <div>
                    {playPileTop.map((card) => (
                        <Card key={card.id} card={card} />
                    ))}
                </div>
                <p>Suit: {currentSuit}</p>
                {pendingText !== null && <p>{pendingText}</p>}
                {canSkip && <button onClick={skipTurn}>Skip</button>}
            </div>

            {phase === 'roundOver' && <button onClick={onNextRound}>Start next round</button>}
            {phase === 'gameOver' && <button onClick={onNewGame}>Start new game</button>}

            <Hand cards={myHand} isMyTurn={isMyTurn} selection={selection} />
        </section>
    );
}
