import { useState, type CSSProperties } from 'react';
import { Card } from './Card';
import { InteractiveCard } from './InteractiveCard';
import styles from './DrawPile.module.css';

type Props = {
    count: number;
    label?: string;
    onClick?: () => void; // no onClick -> can't draw right now
};

export function DrawPile({ count, label, onClick }: Props) {
    const [prevCount, setPrevCount] = useState(count);
    const [change, setChange] = useState(0);
    if (count !== prevCount) {
        setPrevCount(count);
        setChange(count - prevCount);
    }

    const animation = change < 0 ? 'draw' : 'reshuffle';
    const movedCardCount = Math.abs(change);

    return (
        <div className={styles.drawPile}>
            <InteractiveCard label={label} onClick={onClick} />
            <div className={styles.movedCards} data-dimmed={!onClick} aria-hidden="true">
                {Array.from({ length: movedCardCount }, (_, i) => (
                    // the key changes with the count, so every change plays the animation again
                    <span
                        key={`${count}-${i}`}
                        className={styles.movedCard}
                        data-animation={animation}
                        // drawn cards leave from the top, the top one is last in the DOM
                        style={
                            {
                                '--arrival-order':
                                    animation === 'draw' ? movedCardCount - 1 - i : i,
                            } as CSSProperties
                        }
                    >
                        <Card />
                    </span>
                ))}
            </div>
        </div>
    );
}
