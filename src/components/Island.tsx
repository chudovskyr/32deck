import type { ReactNode } from 'react';
import styles from './Island.module.css';

type Props = {
    heading?: ReactNode;
    children: ReactNode;
};

export function Island({ heading, children }: Props) {
    return (
        <section className={styles.island}>
            {heading && <h2 className={styles.heading}>{heading}</h2>}
            {children}
        </section>
    );
}
