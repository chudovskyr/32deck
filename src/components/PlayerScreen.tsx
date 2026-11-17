import type { CSSProperties } from 'react';
import { type Move, type PlayerView } from '../game';
import { InteractiveCard } from './InteractiveCard';
import { Hand } from './Hand';
import { Opponent } from './Opponent';
import { useCardSelection } from '../hooks/useCardSelection';
import { PlayPile } from './PlayPile';
import { ButtonBar } from './ButtonBar';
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

function getSeatAngle(seat: number, playerCount: number): number {
    return 90 + (seat / playerCount) * 360;
}

function getPendingHint({ pending, canDraw, canSkip }: PlayerView): string | null {
    if (pending?.type === 'skips' && canSkip) {
        return 'play ace or skip';
    }
    if (pending?.type === 'draws' && canDraw) {
        return `play 7 or draw ${pending.count} cards`;
    }
    return null;
}

type Props = {
    playerView: PlayerView;
    roomCode?: string; // online game only
    offlinePlayerIds?: string[]; // online game only
    onMove: (move: Move) => void;
    onNextRound: () => void;
    onPlayAgain: () => void;
    onLeave?: () => void;
};

export function PlayerScreen({
    playerView,
    roomCode,
    offlinePlayerIds = [],
    onMove,
    onNextRound,
    onPlayAgain,
    onLeave,
}: Props) {
    const {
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

    const hints: string[] = [
        getPendingHint(playerView),
        selection.showPlayButton ? 'you can play multiple cards' : null,
    ].filter((hint) => hint !== null);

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
        <section className={styles.screen}>
            <header className={styles.header}>
                <p className={styles.gameInfo}>
                    {roomCode && <span>room #{roomCode}</span>}
                    <span>round X</span>
                </p>
                {onLeave && <button onClick={onLeave}>leave</button>}
            </header>

            <div className={styles.tableArea}>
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
                                <Opponent
                                    opponent={opp}
                                    isOffline={offlinePlayerIds.includes(opp.id)}
                                />
                            </li>
                        ))}
                    </ul>

                    <div className={styles.piles}>
                        <PlayPile cards={playPileTop} />
                        <InteractiveCard
                            onClick={
                                canDraw && selection.pickingSuitAt === null ? drawCard : undefined
                            }
                        />
                        <span className={`${styles.chip} ${styles.suitChip}`}>
                            {currentSuit} (suit)
                        </span>
                        {pending && (
                            <span className={`${styles.chip} ${styles.pendingChip}`}>
                                {pending.type} +{pending.count}
                            </span>
                        )}
                    </div>

                    {phase === 'playing' && (
                        <span
                            className={`${styles.chip} ${styles.turnChip}`}
                            style={
                                {
                                    '--angle': `${getSeatAngle(currentSeat, playerCount) + 15}deg`,
                                } as CSSProperties
                            }
                        >
                            {currentPlayerId === myId ? 'your turn' : 'on turn'}
                        </span>
                    )}
                </div>
            </div>

            <div className={styles.actionArea}>
                {phase === 'roundOver' && <p>{getLoserName(roundLoserId)} lost the round</p>}
                {phase === 'gameOver' && <p>{getLoserName(gameLoserId)} lost the game</p>}
                <ButtonBar
                    selection={selection}
                    onSkip={canSkip ? skipTurn : undefined}
                    onNextRound={phase === 'roundOver' ? onNextRound : undefined}
                    onPlayAgain={phase === 'gameOver' ? onPlayAgain : undefined}
                />
                <ul className={styles.hints}>
                    {hints.map((hint) => (
                        <li key={hint}>[{hint}]</li>
                    ))}
                </ul>
            </div>

            <Hand cards={myHand} selection={selection} />
        </section>
    );
}
