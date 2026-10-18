import type { Card } from '../deck';

type Props = { card?: Card; onClick?: () => void };

export function Card({ card, onClick }: Props) {
    return (
        <button onClick={onClick} disabled={!onClick}>
            {card && `${card.rank} of ${card.suit}`}
        </button>
    );
}
