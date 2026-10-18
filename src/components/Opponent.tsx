import type { PlayerView } from '../engine';
import { Card } from './Card';

type Props = { opponent: PlayerView['opponents'][number]; isCurrent: boolean };

export function Opponent({ opponent, isCurrent }: Props) {
    const { name, cardCount } = opponent;

    return (
        <>
            <h3>{name}</h3>
            {isCurrent && <span>On turn</span>}
            <p>{cardCount} cards</p>
            <div>
                {Array.from({ length: cardCount }, (_, i) => (
                    <Card key={i} />
                ))}
            </div>
        </>
    );
}
