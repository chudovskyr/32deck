import type { CardSelection } from '../hooks/useCardSelection';
import { Button } from './Button';
import { SuitPicker } from './SuitPicker';
import styles from './ButtonBar.module.css';

type Props = {
    selection: CardSelection;
    onSkip?: () => void;
    onNextRound?: () => void;
    onPlayAgain?: () => void;
    isPending: boolean;
};

export function ButtonBar({ selection, onNextRound, onPlayAgain, onSkip, isPending }: Props) {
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
            {selection.showPlayButton && (
                <Button
                    onClick={selection.handlePlayButtonClick}
                    className={styles.button}
                    disabled={selection.isPickingSuit || isPending}
                >
                    {selection.selectedRank === 'ober' ? 'pick suit' : 'play cards'}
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
