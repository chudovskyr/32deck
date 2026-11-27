import type { CSSProperties } from 'react';
import type { PlayerView } from '../../shared/game';
import { Card } from './Card';
import styles from './Opponent.module.css';

type Props = {
    opponent: PlayerView['opponents'][number];
    isOnTurn: boolean;
    isOffline: boolean;
};

export function Opponent({ opponent, isOnTurn, isOffline }: Props) {
    const { name, cardCount } = opponent;

    return (
        <>
            <h3 className={styles.name}>
                {name}
                {isOffline && ' (offline)'}
                {isOnTurn && (
                    <span className={styles.turn}>
                        {[...'on turn'].map((letter, i) => (
                            <span
                                key={i}
                                className={styles.letter}
                                style={{ '--i': i } as CSSProperties}
                            >
                                {letter}
                            </span>
                        ))}
                    </span>
                )}
            </h3>
            <div className={styles.cards} style={{ '--n': cardCount } as CSSProperties}>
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
