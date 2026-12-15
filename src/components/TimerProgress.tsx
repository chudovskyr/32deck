import type { CSSProperties } from 'react';
import type { TurnTimer } from '../../shared/socketEvents';
import styles from './TimerProgress.module.css';

type Props = {
    turnTimer: TurnTimer;
    className: string; // the look from parent
};

// negative delay = the animation starts as if it ran for elapsedMs already
function getFillStyle({ endsInMs, totalMs }: TurnTimer): CSSProperties {
    const elapsedMs = totalMs - endsInMs;
    return { animationDuration: `${totalMs}ms`, animationDelay: `${-elapsedMs}ms` };
}

// the parent styles it via className and clips it with overflow: hidden
export function TimerProgress({ turnTimer, className }: Props) {
    return (
        // a new key on every update restarts the animation in sync with the server
        <span
            key={turnTimer.endsInMs}
            className={`${styles.progress} ${className}`}
            style={getFillStyle(turnTimer)}
        />
    );
}
