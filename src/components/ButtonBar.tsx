import type { CardSelection } from '../hooks/useCardSelection';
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
                <button className={styles.button} onClick={onNextRound}>
                    start next round
                </button>
            )}
            {onPlayAgain && (
                <button className={styles.button} onClick={onPlayAgain}>
                    play again
                </button>
            )}
            {onSkip && (
                <button className={styles.button} onClick={onSkip}>
                    skip
                </button>
            )}
            {selection.showPlayButton && (
                <button onClick={selection.handlePlayButtonClick} className={styles.button}>
                    {selection.selectedRank === 'ober' ? 'pick suit' : 'play cards'}
                </button>
            )}
            {selection.pickingSuitAt === 'playButton' && (
                <SuitPicker onPick={selection.pickSuit} onCancel={selection.clearSelection} />
            )}
        </div>
    );
}
