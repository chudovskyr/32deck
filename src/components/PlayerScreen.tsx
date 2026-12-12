import type { CSSProperties } from 'react';
import { type Move, type PlayerView } from '../../shared/game';
import type { TurnTimer } from '../../shared/socketEvents';
import { DrawPile } from './DrawPile';
import { Hand } from './Hand';
import { Opponent } from './Opponent';
import { useCardSelection } from '../hooks/useCardSelection';
import { PlayPile } from './PlayPile';
import { Button } from './Button';
import { ButtonBar } from './ButtonBar';
import styles from './PlayerScreen.module.css';

type Phase = 'playing' | 'roundOver' | 'gameOver';

function getPhase({ loser }: PlayerView): Phase {
    if (!loser) {
        return 'playing';
    }
    return loser.isGameLoser ? 'gameOver' : 'roundOver';
}

const SEAT_ANGLES: Record<number, number[]> = {
    1: [270],
    2: [215, 325],
    3: [195, 270, 345],
    4: [180, 240, 300, 360],
};

function getPendingHint({ rules, pending, canDraw, canSkip }: PlayerView): string | null {
    if (pending?.type === 'skips' && canSkip) {
        return `play ${rules.skipRank} or skip`;
    }
    if (pending?.type === 'draws' && canDraw) {
        return `play ${rules.drawRank} or draw ${pending.count} cards`;
    }
    return null;
}

function getEffectText({ pending, playPileTop, currentSuit }: PlayerView): string | null {
    if (pending) {
        return `${pending.type} +${pending.count}`;
    }
    if (playPileTop.at(-1)?.suit !== currentSuit) {
        return `suit: ${currentSuit}`;
    }
    return null;
}

// negative delay = the animation starts as if it ran for elapsedMs already
function getFillStyle({ endsInMs, totalMs }: TurnTimer): CSSProperties {
    const elapsedMs = totalMs - endsInMs;
    return { animationDuration: `${totalMs}ms`, animationDelay: `${-elapsedMs}ms` };
}

type ActionTextProps = { playerView: PlayerView; turnTimer: TurnTimer | null };

function ActionText({ playerView, turnTimer }: ActionTextProps) {
    const { loser, currentPlayerId, myId, roundNumber } = playerView;

    if (loser) {
        return (
            <p key="loser" className={styles.actionText}>
                <span className={styles.actionName}>{loser.id === myId ? 'You' : loser.name}</span>
                {loser.isGameLoser ? ' lost the game' : ` lost round ${roundNumber}`}
            </p>
        );
    }

    if (currentPlayerId === myId) {
        const hint = getPendingHint(playerView);
        return (
            <p key="turn" className={styles.actionText} data-my-turn>
                {hint ? `your turn, ${hint}` : 'your turn'}
                {turnTimer && (
                    <span
                        key={turnTimer.endsInMs}
                        className={styles.fill}
                        style={getFillStyle(turnTimer)}
                    />
                )}
            </p>
        );
    }

    return null;
}

type Props = {
    playerView: PlayerView;
    roomCode?: string; // online game only
    offlinePlayerIds?: string[]; // online game only
    botIds?: string[]; // online game only
    turnTimer?: TurnTimer | null; // online game only
    isPending?: boolean; // online game only, a move is waiting for the server
    onMove: (move: Move) => void;
    onNextRound: () => void;
    onPlayAgain: () => void;
    onLeave?: () => void;
};

export function PlayerScreen({
    playerView,
    roomCode,
    offlinePlayerIds = [],
    botIds = [],
    turnTimer = null,
    isPending = false,
    onMove,
    onNextRound,
    onPlayAgain,
    onLeave,
}: Props) {
    const {
        rules,
        myHand,
        opponents,
        myId,
        playPileTop,
        drawPileLength,
        currentPlayerId,
        playableCardIds,
        canDraw,
        canSkip,
        roundNumber,
    } = playerView;

    const phase = getPhase(playerView);

    const selection = useCardSelection({
        hand: myHand,
        playableCardIds,
        suitChangerRank: rules.suitChangerRank,
        onPlay: (playedCardIds, suit) => {
            onMove({ playerId: myId, type: 'play', playedCardIds, chosenSuit: suit });
        },
    });

    const isMyTurn = phase === 'playing' && currentPlayerId === myId;
    const effectText = getEffectText(playerView);
    const canDrawNow = canDraw && !selection.isPickingSuit && !isPending;

    function drawCard() {
        selection.clearSelection();
        onMove({ playerId: myId, type: 'draw' });
    }

    function skipTurn() {
        selection.clearSelection();
        onMove({ playerId: myId, type: 'skip' });
    }

    return (
        <section className={styles.screen}>
            <header className={styles.header}>
                <p className={styles.gameInfo}>
                    {roomCode && <span>room #{roomCode}</span>}
                    <span>round {roundNumber}</span>
                </p>
                {onLeave && (
                    <Button variant="danger" onClick={onLeave} disabled={isPending}>
                        leave
                    </Button>
                )}
            </header>

            <div className={styles.table}>
                <ul className={styles.seats}>
                    {opponents.map((opp, i) => (
                        <li
                            key={opp.id}
                            className={styles.seat}
                            style={
                                {
                                    '--seat-angle': `${SEAT_ANGLES[opponents.length][i]}deg`,
                                } as CSSProperties
                            }
                        >
                            <Opponent
                                opponent={opp}
                                isOnTurn={phase === 'playing' && opp.id === currentPlayerId}
                                isOffline={offlinePlayerIds.includes(opp.id)}
                                isBot={botIds.includes(opp.id)}
                                turnTimer={turnTimer}
                            />
                        </li>
                    ))}
                </ul>

                <div className={styles.playArea}>
                    <div className={styles.piles}>
                        <PlayPile cards={playPileTop} />
                        <DrawPile
                            count={drawPileLength}
                            label={canDrawNow ? 'draw' : undefined}
                            onClick={canDrawNow ? drawCard : undefined}
                        />
                    </div>
                    <div className={styles.effectSlot}>
                        {effectText && (
                            <span
                                key={effectText}
                                className={styles.effect}
                                data-my-turn={isMyTurn}
                            >
                                {effectText}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            <div className={styles.actionArea}>
                <ActionText playerView={playerView} turnTimer={turnTimer} />
                <ButtonBar
                    selection={selection}
                    isMyTurn={isMyTurn}
                    isPending={isPending}
                    onSkip={canSkip ? skipTurn : undefined}
                    onNextRound={phase === 'roundOver' ? onNextRound : undefined}
                    onPlayAgain={phase === 'gameOver' ? onPlayAgain : undefined}
                />
            </div>

            <Hand cards={myHand} selection={selection} />
        </section>
    );
}
