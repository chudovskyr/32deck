import type { CSSProperties } from 'react';
import { SUITS, type Suit } from '../../shared/deck';
import { Button } from './Button';
import styles from './SuitPicker.module.css';

type Props = { onPick: (suit: Suit) => void; onCancel: () => void; disabled?: boolean };

export function SuitPicker({ onPick, onCancel, disabled }: Props) {
    return (
        <>
            {SUITS.map((suit) => (
                <Button
                    key={suit}
                    className={styles.suit}
                    style={{ '--suit-color': `var(--color-${suit})` } as CSSProperties}
                    onClick={() => onPick(suit)}
                    disabled={disabled}
                >
                    <svg viewBox="0 0 100 100" className={styles.icon} aria-hidden="true">
                        <use href={`#${suit}`} />
                    </svg>
                    pick {suit}
                </Button>
            ))}
            <Button
                variant="danger"
                className={styles.cancel}
                onClick={onCancel}
                aria-label="cancel"
            >
                ×
            </Button>
        </>
    );
}
