import type { Card as CardType } from '../deck';
import type { CardSelection } from '../hooks/useCardSelection';
import { InteractiveCard } from './InteractiveCard';
import { SuitPicker } from './SuitPicker';
import styles from './Hand.module.css';
import type { CSSProperties } from 'react';

type Props = {
    cards: CardType[];
    selection: CardSelection;
};

export function Hand({ cards, selection }: Props) {
    const suitPicker = (
        <SuitPicker onPick={selection.pickSuit} onCancel={selection.clearSelection} />
    );

    return (
        <div>
            <ul className={styles.hand} style={{ '--n': cards.length } as CSSProperties}>
                {cards.map((card) => {
                    const selectedIndex = selection.selectedCardsIds.indexOf(card.id);
                    return (
                        <li key={card.id} className={styles.cardSlot}>
                            <InteractiveCard
                                card={card}
                                isSelected={selectedIndex !== -1}
                                onClick={
                                    selection.canBeClicked(card)
                                        ? () => selection.handleCardClick(card)
                                        : undefined
                                }
                            />
                            {selectedIndex !== -1 && selection.pickingSuitAt !== 'card' && (
                                <span>(Selected {selectedIndex + 1})</span>
                            )}
                            {selection.pickingSuitAt === 'card' &&
                                selectedIndex === 0 &&
                                suitPicker}
                        </li>
                    );
                })}
            </ul>
            <div className={styles.playButtonSlot}>
                {selection.selectedCardsIds.length > 0 && selection.pickingSuitAt !== 'card' && (
                    <button onClick={selection.handlePlayButtonClick}>
                        {selection.selectedRank === 'ober' ? 'Pick suit' : 'Play cards'}
                    </button>
                )}
                {selection.pickingSuitAt === 'playButton' && suitPicker}
            </div>
        </div>
    );
}
