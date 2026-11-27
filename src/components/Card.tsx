import type { Card as CardType, Rank } from '../../shared/deck';
import { getSuitSpots } from './suitSpots';
import styles from './Card.module.css';

type Props = { card?: CardType };

const FACE_CARDS: Rank[] = ['unter', 'ober', 'king'];
const NUMBER_RANKS: Rank[] = ['7', '8', '9', '10'];

// 90 × 66 box is about the shape of a half of the card,
// the drawings come from drawings.svg rendered in App
function Artwork({ card: { rank, suit } }: { card: CardType }) {
    return (
        <svg viewBox="0 0 90 66" className={styles.artwork}>
            {FACE_CARDS.includes(rank) && <use href={`#${rank}`} className={styles.figure} />}
            {getSuitSpots(rank, suit).map(({ x, y, size, tilt = 0, mirrored = false }, index) => (
                <use
                    key={index}
                    href={`#${suit}`}
                    className={styles.suit}
                    x={-size / 2} // center
                    y={-size / 2}
                    width={size}
                    height={size}
                    transform={`translate(${x} ${y}) scale(${mirrored ? -1 : 1} 1) rotate(${tilt})`}
                />
            ))}
            {rank === '10' && (
                <text x={45} y={13} fontSize={15} textAnchor="middle" className={styles.numeral}>
                    X
                </text>
            )}
        </svg>
    );
}

function Half({ card, upsideDown }: { card: CardType; upsideDown?: boolean }) {
    return (
        <span className={styles.half} data-upside-down={upsideDown}>
            <Artwork card={card} />
            {/* label in the corner with rank + suit */}
            <span className={styles.cornerLabel}>
                {NUMBER_RANKS.includes(card.rank) ? card.rank : card.rank[0].toUpperCase()}
                <svg viewBox="0 0 100 100" className={styles.cornerSuit}>
                    <use href={`#${card.suit}`} />
                </svg>
            </span>
        </span>
    );
}

export function Card({ card }: Props) {
    return (
        <span
            className={styles.card}
            data-side={card ? 'front' : 'back'}
            style={card && { color: `var(--color-${card.suit})` }}
        >
            {card && (
                <>
                    <span className={styles.front} aria-hidden="true">
                        <Half card={card} />
                        <span className={styles.divider} />
                        <Half card={card} upsideDown />
                    </span>
                    <span className={styles.name}>
                        {card.rank} of {card.suit}
                    </span>
                </>
            )}
        </span>
    );
}
