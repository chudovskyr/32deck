import { useState, type ComponentProps } from 'react';
import { useTemporaryHighlight } from '../hooks/useTemporaryHighlight';
import styles from './Select.module.css';

// highlights itself for a moment when the value changes
export function Select({ value, ...rest }: ComponentProps<'select'>) {
    const [prevValue, setPrevValue] = useState(value);
    const [highlightId, showHighlight] = useTemporaryHighlight(1000);

    if (value !== prevValue) {
        setPrevValue(value);
        showHighlight();
    }

    return (
        <select
            className={styles.select}
            data-changed={highlightId !== null}
            value={value}
            {...rest}
        />
    );
}
