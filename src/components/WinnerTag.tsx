import { Tag } from './Tag';
import styles from './WinnerTag.module.css';

type Props = {
    place: number;
};

function getPlaceLabel(place: number) {
    const suffix = ['st', 'nd', 'rd'][place - 1] ?? 'th';
    return `${place}${suffix}`;
}

function Laurel({ flipped = false }: { flipped?: boolean }) {
    return (
        <svg
            viewBox="0 0 150 80"
            className={`${styles.laurel} ${flipped ? styles.flipped : ''}`}
            aria-hidden="true"
        >
            <use href="#laurel" />
        </svg>
    );
}

export function WinnerTag({ place }: Props) {
    const isFirst = place === 1;

    return (
        <Tag variant="winner" size="large" className={styles.winner}>
            {isFirst && <Laurel flipped />}
            {getPlaceLabel(place)}
            {isFirst && <Laurel />}
        </Tag>
    );
}
