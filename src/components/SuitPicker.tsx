import { SUITS, type Suit } from '../../shared/deck';
import { Button } from './Button';
import styles from './SuitPicker.module.css';

type Props = { onPick: (suit: Suit) => void; onCancel: () => void; disabled?: boolean };

export function SuitPicker({ onPick, onCancel, disabled }: Props) {
    return (
        <div className={styles.suitPicker}>
            {SUITS.map((suit) => (
                <Button
                    key={suit}
                    className={styles.suit}
                    onClick={() => onPick(suit)}
                    disabled={disabled}
                >
                    {suit}
                </Button>
            ))}
            <Button
                className={styles.cancel}
                onClick={onCancel}
                aria-label="Cancel"
                variant="danger"
            >
                ×
            </Button>
        </div>
    );
}
