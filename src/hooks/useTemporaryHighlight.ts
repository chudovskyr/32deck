import { useEffect, useState } from 'react';

// a new id restarts the timer and the pop animation
export function useTemporaryHighlight(durationMs: number) {
    const [highlightId, setHighlightId] = useState<number | null>(null);

    useEffect(() => {
        if (highlightId === null) {
            return;
        }
        const timeoutId = setTimeout(() => setHighlightId(null), durationMs);
        return () => clearTimeout(timeoutId);
    }, [highlightId, durationMs]);

    function showHighlight() {
        setHighlightId((id) => (id === null ? 1 : id + 1));
    }

    return [highlightId, showHighlight] as const;
}
