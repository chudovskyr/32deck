import type { CSSProperties } from 'react';
import type { PlayerView } from '../../shared/game';
import type { TurnTimer } from '../../shared/socketEvents';
import { Card } from './Card';
import styles from './Opponent.module.css';

type Props = {
    opponent: PlayerView['opponents'][number];
    isOnTurn: boolean;
    isOffline: boolean;
    isBot: boolean;
    turnTimer: TurnTimer | null;
};

// negative delay = the animation starts as if it ran for elapsedMs already
function getFillStyle({ endsInMs, totalMs }: TurnTimer): CSSProperties {
    const elapsedMs = totalMs - endsInMs;
    return { animationDuration: `${totalMs}ms`, animationDelay: `${-elapsedMs}ms` };
}

export function Opponent({ opponent, isOnTurn, isOffline, isBot, turnTimer }: Props) {
    const { name, cardCount } = opponent;

    return (
        <>
            <h3 className={styles.name}>
                {name}
                {isOffline && ' (offline)'}
                {isBot && ' (bot)'}
                {isOnTurn && (
                    <span className={styles.turn}>
                        {turnTimer && (
                            // a new key on every update restarts the fill in sync with the server
                            <span
                                key={turnTimer.endsInMs}
                                className={styles.fill}
                                style={getFillStyle(turnTimer)}
                            />
                        )}
                        {[...'on turn'].map((letter, i) => (
                            <span
                                key={i}
                                className={styles.letter}
                                style={{ animationDelay: `${i * 50}ms` }}
                            >
                                {letter}
                            </span>
                        ))}
                    </span>
                )}
            </h3>
            <div
                className={styles.cards}
                data-on-turn={isOnTurn}
                style={{ '--n': cardCount } as CSSProperties}
            >
                {Array.from({ length: cardCount }, (_, i) => (
                    <Card key={i} />
                ))}
            </div>
            <p className={styles.count}>
                {cardCount === 0 && 'No cards left'}
                {cardCount > 5 && `(${cardCount} cards)`}
            </p>
        </>
    );
}
