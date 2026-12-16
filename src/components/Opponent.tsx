import { useState, type CSSProperties } from 'react';
import type { PlayerView } from '../../shared/game';
import type { TurnTimer } from '../../shared/socketEvents';
import { Card } from './Card';
import { Tag } from './Tag';
import { TimerProgress } from './TimerProgress';
import { WavingText } from './WavingText';
import styles from './Opponent.module.css';

type Props = {
    opponent: PlayerView['opponents'][number];
    isOnTurn: boolean;
    isOffline: boolean;
    isBot: boolean;
    turnTimer: TurnTimer | null;
};

export function Opponent({ opponent, isOnTurn, isOffline, isBot, turnTimer }: Props) {
    const { name, cardCount } = opponent;

    const [prevCount, setPrevCount] = useState(cardCount);
    const [firstNewIndex, setFirstNewIndex] = useState(0);
    if (cardCount !== prevCount) {
        setPrevCount(cardCount);
        setFirstNewIndex(prevCount);
    }

    return (
        <div className={styles.opponent}>
            <div className={styles.header}>
                <h3 className={styles.name}>{name}</h3>
                <div className={styles.tags}>
                    {isOffline && (
                        <Tag variant="offline" size="large">
                            offline
                        </Tag>
                    )}
                    {isBot && (
                        <Tag variant="bot" size="large">
                            bot
                        </Tag>
                    )}
                    {isOnTurn && (
                        <Tag variant="turn" size="large" className={styles.turn}>
                            {turnTimer && (
                                <TimerProgress turnTimer={turnTimer} className={styles.timer} />
                            )}
                            <WavingText text="on turn" loop />
                        </Tag>
                    )}
                </div>
            </div>
            <div
                className={styles.cards}
                data-on-turn={isOnTurn}
                style={{ '--card-count': cardCount } as CSSProperties}
            >
                {Array.from({ length: cardCount }, (_, i) => (
                    <span
                        key={i}
                        className={styles.cardSlot}
                        style={
                            {
                                '--card-index': i,
                                '--arrival-order': Math.max(i - firstNewIndex, 0),
                            } as CSSProperties
                        }
                    >
                        <Card />
                        {i === cardCount - 1 && <span className={styles.number}>{cardCount}</span>}
                    </span>
                ))}
            </div>
            <p className={styles.count}>
                {cardCount === 0 && 'no cards'}
                {cardCount > 5 && `(${cardCount} cards)`}
            </p>
        </div>
    );
}
