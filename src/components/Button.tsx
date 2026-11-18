import type { ComponentProps } from 'react';
import styles from './Button.module.css';

type Props = ComponentProps<'button'> & {
    variant?: 'default' | 'danger';
};

export function Button({ variant = 'default', className, ...rest }: Props) {
    return (
        <button
            className={`${styles.button} ${className ?? ''}`}
            data-variant={variant}
            {...rest}
        />
    );
}
