import type { ReactNode } from 'react';
import styles from './Tag.module.css';

type Props = {
    variant?: 'me' | 'bot' | 'offline' | 'temporary' | 'turn' | 'winner';
    size?: 'small' | 'large';
    className?: string;
    children: ReactNode;
};

export function Tag({ variant, size = 'small', className, children }: Props) {
    return (
        <span
            className={`${styles.tag} ${className ?? ''}`}
            data-variant={variant}
            data-size={size}
        >
            {children}
        </span>
    );
}
