import type { Card } from '../deck';

export function Card({ card, onClick }: { card: Card; onClick?: () => void }) {
    return <button onClick={onClick}>{card.id}</button>;
}
