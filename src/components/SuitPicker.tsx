import { SUITS, type Suit } from '../deck';
import styles from './SuitPicker.module.css';

type Props = { onPick: (suit: Suit) => void; onCancel: () => void };

export function SuitPicker({ onPick, onCancel }: Props) {
    return (
        <div className={styles.suitPicker}>
            {SUITS.map((suit) => (
                <button key={suit} className={styles.suit} onClick={() => onPick(suit)}>
                    {suit}
                </button>
            ))}
            <button className={styles.cancel} onClick={onCancel} aria-label="Cancel">
                ×x
            </button>
        </div>
    );
}
