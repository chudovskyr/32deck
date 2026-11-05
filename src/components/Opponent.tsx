import type { PlayerView } from '../game';
import { Card } from './Card';
import styles from './Opponent.module.css';

type Props = { opponent: PlayerView['opponents'][number]; isCurrent: boolean };

export function Opponent({ opponent, isCurrent }: Props) {
    const { name, cardCount } = opponent;

    return (
        <>
            <h3>{name}</h3>
            {isCurrent && <span>On turn</span>}
            <div className={styles.cards}>
                {Array.from({ length: cardCount }, (_, i) => (
                    <Card key={i} />
                ))}
            </div>
            <p className={styles.count}>
                (
                {cardCount === 0
                    ? 'No cards left'
                    : `${cardCount} ${cardCount > 1 ? 'cards' : 'card'}`}
                )
            </p>
        </>
    );
}
