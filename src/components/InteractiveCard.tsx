import { useState } from 'react';
import type { Card as CardType } from '../../shared/deck';
import { Card } from './Card';
import styles from './InteractiveCard.module.css';

type Props = {
    card?: CardType;
    selectedOrder?: number;
    showOrder?: boolean;
    label?: string;
    onClick?: () => void; // no onClick -> not playable right now
};

export function InteractiveCard({ card, selectedOrder, showOrder, label, onClick }: Props) {
    const [isShaking, setIsShaking] = useState(false);

    const canClick = onClick !== undefined;
    const isSelected = selectedOrder !== undefined;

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
            aria-pressed={card ? isSelected : undefined} // the draw pile isn't a toggle
            data-shaking={isShaking}
            onAnimationEnd={() => setIsShaking(false)}
        >
            <Card card={card} />
            {label && <span className={styles.label}>{label}</span>}
            {isSelected && showOrder && <span className={styles.order}>{selectedOrder}</span>}
        </button>
    );
}
