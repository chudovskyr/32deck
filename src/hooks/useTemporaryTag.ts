import { useEffect, useState } from 'react';

// a new id restarts the timer and the pop animation
export function useTemporaryTag(durationMs: number) {
    const [tagId, setTagId] = useState<number | null>(null);

    useEffect(() => {
        if (tagId === null) {
            return;
        }
        const timeoutId = setTimeout(() => setTagId(null), durationMs);
        return () => clearTimeout(timeoutId);
    }, [tagId, durationMs]);

    function showTag() {
        setTagId((id) => (id === null ? 1 : id + 1));
    }

    return [tagId, showTag] as const;
}
