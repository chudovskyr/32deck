import type { CSSProperties } from 'react';
import type { Suit } from '../../shared/deck';
import type { PlayerView } from '../../shared/games/mauMau/game';
import styles from './EffectBadge.module.css';

type Effect = { text: string; suit?: Suit };

function getEffect({ pending, playPileTop, currentSuit }: PlayerView): Effect | null {
    if (pending) {
        const text =
            pending.type === 'draws' ? `+${pending.count} draws` : `skip x${pending.count}`;
        return { text };
    }
    if (playPileTop.at(-1)?.suit !== currentSuit) {
        return { text: currentSuit, suit: currentSuit };
    }
    return null;
}

export function EffectBadge({ playerView }: { playerView: PlayerView }) {
    const effect = getEffect(playerView);
    if (!effect) {
        return null;
    }

    return (
        <span
            key={effect.text}
            className={styles.effect}
            style={
                effect.suit &&
                ({ '--effect-color': `var(--color-${effect.suit})` } as CSSProperties)
            }
        >
            {effect.suit && (
                <svg viewBox="0 0 100 100" className={styles.icon} aria-hidden="true">
                    <use href={`#${effect.suit}`} />
                </svg>
            )}
            {effect.text}
        </span>
    );
}
