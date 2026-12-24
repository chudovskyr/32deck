import { useState, type CSSProperties } from 'react';
import { Card } from './Card';
import { CardCount } from './CardCount';
import { InteractiveCard } from './InteractiveCard';
import styles from './DrawPile.module.css';

type FakeCardsProps = {
    countChange: number; // negative = cards drawn, positive = cards reshuffled from the play pile
    isDimmed: boolean;
};

// only for animations, the real pile is just two cards max
function FakeCards({ countChange, isDimmed }: FakeCardsProps) {
    const isDraw = countChange < 0;
    const cardCount = Math.abs(countChange);

    return (
        <div className={styles.fakeCards} aria-hidden="true">
            {Array.from({ length: cardCount }, (_, i) => {
                // the last card lies on top, so it's drawn first
                const order = isDraw ? cardCount - 1 - i : i;

                return (
                    <span
                        key={i}
                        className={styles.fakeCard}
                        data-animation={isDraw ? 'draw' : 'reshuffle'}
                        data-dimmed={isDimmed}
                        style={{ '--animation-order': order } as CSSProperties}
                    >
                        <Card />
                    </span>
                );
            })}
        </div>
    );
}

type Props = {
    count: number;
    label?: string;
    onClick?: () => void; // no onClick -> can't draw right now
};

export function DrawPile({ count, label, onClick }: Props) {
    const [prevCount, setPrevCount] = useState(count);
    const [countChange, setCountChange] = useState(0);
    if (count !== prevCount) {
        setPrevCount(count);
        setCountChange(count - prevCount);
    }

    return (
        <div className={styles.drawPile}>
            {count > 1 && (
                <span className={styles.cardBelow}>
                    <Card />
                </span>
            )}
            {count > 0 ? (
                <InteractiveCard label={label} onClick={onClick} />
            ) : onClick ? (
                <button className={styles.emptySlot} onClick={onClick}>
                    <span className={styles.label}>{label}</span>
                </button>
            ) : (
                <div className={styles.emptySlot} />
            )}
            {/* fake cards for animations only, a new key on every change to play the animation again */}
            <FakeCards key={count} countChange={countChange} isDimmed={!onClick} />
            {count > 0 && <CardCount count={count} />}
        </div>
    );
}
