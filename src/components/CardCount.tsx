import styles from './CardCount.module.css';

type Props = {
    count: number;
};

// sits on the bottom-right corner of the nearest positioned parent
export function CardCount({ count }: Props) {
    return <span className={styles.cardCount}>{count}</span>;
}
