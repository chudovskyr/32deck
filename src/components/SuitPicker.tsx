import { SUITS, type Suit } from '../deck';
import { Button } from './Button';
import styles from './SuitPicker.module.css';

type Props = { onPick: (suit: Suit) => void; onCancel: () => void };

export function SuitPicker({ onPick, onCancel }: Props) {
    return (
        <div className={styles.suitPicker}>
            {SUITS.map((suit) => (
                <Button key={suit} className={styles.suit} onClick={() => onPick(suit)}>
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
