import type { CardSelection } from '../hooks/useCardSelection';
import { Button } from './Button';
import { SuitPicker } from './SuitPicker';
import styles from './ButtonBar.module.css';

type Props = {
    selection: CardSelection;
    onSkip?: () => void;
    onNextRound?: () => void;
    onPlayAgain?: () => void;
};

export function ButtonBar({ selection, onNextRound, onPlayAgain, onSkip }: Props) {
    return (
        <div className={styles.buttonBar}>
            {onNextRound && (
                <Button className={styles.button} onClick={onNextRound}>
                    start next round
                </Button>
            )}
            {onPlayAgain && (
                <Button className={styles.button} onClick={onPlayAgain}>
                    play again
                </Button>
            )}
            {onSkip && (
                <Button className={styles.button} onClick={onSkip}>
                    skip
                </Button>
            )}
            {selection.showPlayButton && (
                <Button
                    onClick={selection.handlePlayButtonClick}
                    className={styles.button}
                    disabled={selection.isPickingSuit}
                >
                    {selection.selectedRank === 'ober' ? 'pick suit' : 'play cards'}
                </Button>
            )}
            {selection.isPickingSuit && (
                <SuitPicker onPick={selection.pickSuit} onCancel={selection.clearSelection} />
            )}
        </div>
    );
}
