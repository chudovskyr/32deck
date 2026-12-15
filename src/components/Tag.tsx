import type { ReactNode } from 'react';
import styles from './Tag.module.css';

type Props = {
    variant?: 'me' | 'bot' | 'offline' | 'temporary' | 'turn';
    className?: string;
    children: ReactNode;
};

export function Tag({ variant, className, children }: Props) {
    return (
        <span className={`${styles.tag} ${className ?? ''}`} data-variant={variant}>
            {children}
        </span>
    );
}
