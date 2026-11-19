import type { CSSProperties } from 'react';
import { type Move, type PlayerView } from '../game';
import { InteractiveCard } from './InteractiveCard';
import { Hand } from './Hand';
import { Opponent } from './Opponent';
import { useCardSelection } from '../hooks/useCardSelection';
import { PlayPile } from './PlayPile';
import { Button } from './Button';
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

const SEAT_ANGLES: Record<number, number[]> = {
    1: [270],
    2: [215, 325],
    3: [195, 270, 345],
    4: [180, 240, 300, 360],
};

function getLoserName({ myId, opponents }: PlayerView, loserId: string | null) {
    return loserId === myId ? 'You' : opponents.find((o) => o.id === loserId)?.name;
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

function getEffectText({ pending, playPileTop, currentSuit }: PlayerView): string | null {
    if (pending) {
        return `${pending.type} +${pending.count}`;
    }
    if (playPileTop.at(-1)?.rank === 'ober') {
        return `suit: ${currentSuit}`;
    }
    return null;
}

type ActionText = { name?: string; text: string };

function getActionText(playerView: PlayerView): ActionText | null {
    const { roundLoserId, gameLoserId, currentPlayerId, myId } = playerView;
    if (gameLoserId) {
        return { name: getLoserName(playerView, gameLoserId), text: 'lost the game' };
    }
    if (roundLoserId) {
        return { name: getLoserName(playerView, roundLoserId), text: 'lost the round' };
    }
    if (currentPlayerId === myId) {
        const hint = getPendingHint(playerView);
        return { text: hint ? `your turn, ${hint}` : 'your turn' };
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
        currentPlayerId,
        playableCardIds,
        canDraw,
        canSkip,
    } = playerView;

    const phase = getPhase(playerView);

    const selection = useCardSelection({
        hand: myHand,
        playableCardIds,
        onPlay: (playedCardsIds, suit) => {
            onMove({ playerId: myId, type: 'play', playedCardsIds, chosenSuit: suit });
        },
    });

    const actionText = getActionText(playerView);
    const isMyTurn = phase === 'playing' && currentPlayerId === myId;
    const effectText = getEffectText(playerView);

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
                    <span>round X</span>
                </p>
                {onLeave && (
                    <Button variant="danger" onClick={onLeave}>
                        leave
                    </Button>
                )}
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
                                        '--angle': `${SEAT_ANGLES[opponents.length][i]}deg`,
                                    } as CSSProperties
                                }
                            >
                                <Opponent
                                    opponent={opp}
                                    isOnTurn={phase === 'playing' && opp.id === currentPlayerId}
                                    isOffline={offlinePlayerIds.includes(opp.id)}
                                />
                            </li>
                        ))}
                    </ul>

                    <div className={styles.playArea}>
                        <div className={styles.piles}>
                            <PlayPile cards={playPileTop} />
                            <InteractiveCard
                                onClick={
                                    canDraw && selection.pickingSuitAt === null
                                        ? drawCard
                                        : undefined
                                }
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
            </div>

            <div className={styles.actionArea}>
                {actionText && (
                    <p className={styles.actionText} data-my-turn={isMyTurn}>
                        {actionText.name && (
                            <span className={styles.actionName}>{actionText.name}</span>
                        )}{' '}
                        {actionText.text}
                    </p>
                )}
                <ButtonBar
                    selection={selection}
                    onSkip={canSkip ? skipTurn : undefined}
                    onNextRound={phase === 'roundOver' ? onNextRound : undefined}
                    onPlayAgain={phase === 'gameOver' ? onPlayAgain : undefined}
                />
            </div>

            <Hand cards={myHand} selection={selection} />
        </section>
    );
}
