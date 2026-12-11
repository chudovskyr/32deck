import styles from './Logo.module.css';

type Props = {
    pop?: boolean;
};

export function Logo({ pop = false }: Props) {
    return <h1 className={`${styles.logo} ${pop ? styles.pop : ''}`}>32deck</h1>;
}
