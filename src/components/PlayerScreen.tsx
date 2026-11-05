import type { CSSProperties } from 'react';
import { type Move, type PlayerView, type Pending } from '../game';
import { InteractiveCard } from './InteractiveCard';
import { Hand } from './Hand';
import { Opponent } from './Opponent';
import { useCardSelection } from '../hooks/useCardSelection';
import { PlayPile } from './PlayPile';
import styles from './PlayerScreen.module.css';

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

function getSeatAngle(seat: number, playerCount: number): number {
    return 90 + (seat / playerCount) * 360;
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
    const currentSeat =
        currentPlayerId === myId ? 0 : opponents.findIndex((opp) => opp.id === currentPlayerId) + 1;
    const playerCount = opponents.length + 1;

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
                {phase === 'roundOver' && <span>{getLoserName(roundLoserId)} lost the round</span>}
                {phase === 'gameOver' && <span>{getLoserName(gameLoserId)} lost the game</span>}
            </header>

            <div className={styles.table}>
                <ul className={styles.seats}>
                    {opponents.map((opp, i) => (
                        <li
                            key={opp.id}
                            className={styles.seat}
                            style={
                                {
                                    '--angle': `${getSeatAngle(i + 1, playerCount)}deg`,
                                } as CSSProperties
                            }
                        >
                            <Opponent opponent={opp} />
                        </li>
                    ))}
                </ul>

                <div className={styles.piles}>
                    <PlayPile cards={playPileTop} />
                    <InteractiveCard
                        onClick={canDraw && selection.pickingSuitAt === null ? drawCard : undefined}
                    />
                </div>

                <span
                    className={styles.turnChip}
                    style={
                        {
                            '--angle': `${getSeatAngle(currentSeat, playerCount) + 15}deg`,
                        } as CSSProperties
                    }
                >
                    {currentPlayerId === myId ? 'your turn' : 'on turn'}
                </span>
            </div>

            <div>
                <p>Suit: {currentSuit}</p>
                {pendingText !== null && <p>{pendingText}</p>}
                {canSkip && <button onClick={skipTurn}>Skip</button>}
            </div>

            {phase === 'roundOver' && <button onClick={onNextRound}>Start next round</button>}
            {phase === 'gameOver' && <button onClick={onNewGame}>Start new game</button>}

            <Hand cards={myHand} selection={selection} />
        </section>
    );
}
