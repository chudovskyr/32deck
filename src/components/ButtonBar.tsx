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
            {isMyTurn && (
                <Button
                    onClick={selection.handlePlayButtonClick}
                    className={styles.button}
                    disabled={!hasCardsSelected || selection.isPickingSuit || isPending}
                >
                    {selection.needsSuit ? 'pick suit' : 'play cards'}
                </Button>
            )}
            {selection.isPickingSuit && (
                <SuitPicker
                    onPick={selection.pickSuit}
                    onCancel={selection.clearSelection}
                    disabled={isPending}
                />
            )}
        </div>
    );
}
