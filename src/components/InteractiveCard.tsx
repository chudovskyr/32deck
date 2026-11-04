import { useState } from 'react';
import type { Card as CardType } from '../deck';
import { Card } from './Card';
import styles from './InteractiveCard.module.css';

type Props = { card?: CardType; onClick?: () => void }; // no onClick -> not playable right now

export function InteractiveCard({ card, onClick }: Props) {
    const [isShaking, setIsShaking] = useState(false);

    const canClick = onClick !== undefined;

    function handleClick() {
        if (canClick) {
            onClick();
        } else {
            setIsShaking(true);
        }
    }

    return (
        <button
            className={styles.interactiveCard}
            onClick={handleClick}
            aria-disabled={!canClick}
            data-shaking={isShaking}
            onAnimationEnd={() => setIsShaking(false)}
        >
            <Card card={card} />
        </button>
    );
}
