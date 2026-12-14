import type { CardSelection } from '../hooks/useCardSelection';
import { Button } from './Button';
import { SuitPicker } from './SuitPicker';
import styles from './ButtonBar.module.css';

type Props = {
    selection: CardSelection;
    isMyTurn: boolean;
    onSkip?: () => void;
    onNextRound?: () => void;
    onPlayAgain?: () => void;
    isPending: boolean;
};

export function ButtonBar({
    selection,
    isMyTurn,
    onNextRound,
    onPlayAgain,
    onSkip,
    isPending,
}: Props) {
    const hasCardsSelected = selection.selectedCardsIds.length > 0;

    return (
        <div className={styles.buttonBar}>
            {onNextRound && (
                <Button className={styles.button} onClick={onNextRound} disabled={isPending}>
                    start next round
                </Button>
            )}
            {onPlayAgain && (
                <Button className={styles.button} onClick={onPlayAgain} disabled={isPending}>
                    play again
                </Button>
            )}
            {onSkip && (
                <Button className={styles.button} onClick={onSkip} disabled={isPending}>
                    skip
                </Button>
            )}
            {isMyTurn &&
                (selection.needsSuit ? (
                    <SuitPicker
                        onPick={selection.pickSuit}
                        onCancel={selection.clearSelection}
                        disabled={isPending}
                    />
                ) : (
                    <Button
                        onClick={selection.playSelected}
                        className={styles.button}
                        disabled={!hasCardsSelected || isPending}
                    >
                        play cards
                    </Button>
                ))}
        </div>
    );
}
