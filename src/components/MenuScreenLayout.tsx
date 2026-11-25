import type { ReactNode } from 'react';
import styles from './MenuScreenLayout.module.css';

export function MenuScreenLayout({ children }: { children: ReactNode }) {
    return (
        <section className={styles.screen}>
            <h1>32deck</h1>
            <div className={styles.content}>{children}</div>
        </section>
    );
}
