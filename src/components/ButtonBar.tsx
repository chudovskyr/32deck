import type { CardSelection } from '../hooks/useCardSelection';
import { SuitPicker } from './SuitPicker';
import styles from './ButtonBar.module.css';

type Props = {
    selection: CardSelection;
    onSkip?: () => void;
    onNextRound?: () => void;
    onNewGame?: () => void;
};

export function ButtonBar({ selection, onNextRound, onNewGame, onSkip }: Props) {
    const showPlayButton =
        selection.selectedCardsIds.length > 0 && selection.pickingSuitAt !== 'card';

    return (
        <div className={styles.buttonBar}>
            {onNextRound && (
                <button className={styles.button} onClick={onNextRound}>
                    start next round
                </button>
            )}
            {onNewGame && (
                <button className={styles.button} onClick={onNewGame}>
                    start new game
                </button>
            )}
            {onSkip && (
                <button className={styles.button} onClick={onSkip}>
                    skip
                </button>
            )}
            {showPlayButton && (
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
