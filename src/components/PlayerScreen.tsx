import { useEffect, type CSSProperties } from 'react';
import { type Move, type PlayerView } from '../../shared/game';
import type { TurnTimer } from '../../shared/socketEvents';
import { DrawPile } from './DrawPile';
import { EffectBadge } from './EffectBadge';
import { Hand } from './Hand';
import { Opponent } from './Opponent';
import { useCardSelection } from '../hooks/useCardSelection';
import { PlayPile } from './PlayPile';
import { Button } from './Button';
import { ButtonBar } from './ButtonBar';
import { TimerProgress } from './TimerProgress';
import { WinnerTag } from './WinnerTag';
import { WavingText } from './WavingText';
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

type ActionTextProps = { playerView: PlayerView; turnTimer: TurnTimer | null };

function ActionText({ playerView, turnTimer }: ActionTextProps) {
    const { loser, currentPlayerId, myId } = playerView;

    if (loser) {
        return (
            <p key="loser" className={styles.actionText} data-loser>
                <span className={styles.actionName}>{loser.id === myId ? 'you' : loser.name}</span>
                {` lost the ${loser.isGameLoser ? 'game' : 'round'}`}
            </p>
        );
    }

    if (currentPlayerId === myId) {
        return (
            <p key="turn" className={styles.actionText} data-my-turn>
                <WavingText text="your turn" />
                {turnTimer && <TimerProgress turnTimer={turnTimer} className={styles.timer} />}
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
        winnerIds,
        playableCardIds,
        canDraw,
        canSkip,
        roundNumber,
    } = playerView;

    const phase = getPhase(playerView);
    const getPlace = (playerId: string) => winnerIds.indexOf(playerId) + 1 || null;
    const myPlace = getPlace(myId);
    const isMyTurn = phase === 'playing' && currentPlayerId === myId;

    // for phones if the room screen was scrolled down
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    const selection = useCardSelection({
        hand: myHand,
        playableCardIds,
        suitChangerRank: rules.suitChangerRank,
        isMyTurn,
        onPlay: (playedCardIds, suit) => {
            onMove({ playerId: myId, type: 'play', playedCardIds, chosenSuit: suit });
        },
    });

    const canDrawNow = canDraw && !isPending;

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
                    <Button
                        variant="danger"
                        className={styles.leave}
                        onClick={onLeave}
                        disabled={isPending}
                    >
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
                                place={getPlace(opp.id)}
                                turnTimer={turnTimer}
                            />
                        </li>
                    ))}
                </ul>

                <div className={styles.piles}>
                    <PlayPile cards={playPileTop} badge={<EffectBadge playerView={playerView} />} />
                    <DrawPile
                        count={drawPileLength}
                        label={canDrawNow ? 'draw' : undefined}
                        onClick={canDrawNow ? drawCard : undefined}
                    />
                </div>
            </div>

            <div className={styles.actionArea}>
                {myPlace && <WinnerTag place={myPlace} />}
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

            <Hand key={roundNumber} cards={myHand} selection={selection} />
        </section>
    );
}
