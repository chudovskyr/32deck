import { SUITS, type Suit } from '../deck';

type Props = { onPick: (suit: Suit) => void; onCancel: () => void };

export function SuitPicker({ onPick, onCancel }: Props) {
    return (
        <>
            {SUITS.map((suit) => (
                <button key={suit} onClick={() => onPick(suit)}>
                    {suit}
                </button>
            ))}
            <button onClick={onCancel}>Cancel</button>
        </>
    );
}
