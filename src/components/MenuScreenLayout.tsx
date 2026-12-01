import type { ReactNode } from 'react';
import styles from './MenuScreenLayout.module.css';

type Props = {
    children: ReactNode;
    action?: ReactNode; // a button on the right of the header, e.g. leave
};

export function MenuScreenLayout({ children, action }: Props) {
    return (
        <section className={styles.screen}>
            <header className={styles.header}>
                <h1>32deck</h1>
                {action}
            </header>
            <div className={styles.content}>{children}</div>
        </section>
    );
}
