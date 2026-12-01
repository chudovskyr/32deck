import { useState } from 'react';
import { MAX_NAME_LENGTH, ROOM_CODE_LENGTH } from '../../shared/constants';
import type { Card as CardType } from '../../shared/deck';
import type { Result } from '../../shared/result';
import type { JoinRoomPayload } from '../../shared/socketEvents';
import { Button } from './Button';
import { Card } from './Card';
import styles from './StartScreen.module.css';

const NAME_KEY = 'playerName';

const SHOWCASE_CARD: CardType = { id: 'hearts-7', suit: 'hearts', rank: '7' };

type Props = {
    onJoinRoom: (payload: JoinRoomPayload) => Promise<Result>;
    onCreateRoom: (name: string) => Promise<Result>;
};

export function StartScreen({ onJoinRoom, onCreateRoom }: Props) {
    const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '');
    const [roomCode, setRoomCode] = useState(
        () => new URLSearchParams(location.search).get('room') ?? '',
    );
    const [error, setError] = useState<string | null>(null);
    const [isPending, setIsPending] = useState(false);

    const hasName = name.trim().length > 0;

    async function handleCreateRoom() {
        setError(null);
        const trimmedName = name.trim();
        setIsPending(true);
        const result = await onCreateRoom(trimmedName);
        if (!result.ok) {
            setIsPending(false);
            setError(result.error);
            return;
        }
        localStorage.setItem(NAME_KEY, trimmedName);
    }

    async function handleJoinRoom() {
        setError(null);
        const trimmedName = name.trim();
        const trimmedCode = roomCode.trim();
        if (trimmedCode.length !== ROOM_CODE_LENGTH) {
            setError(`room code needs to have ${ROOM_CODE_LENGTH} characters`);
            return;
        }
        setIsPending(true);
        const result = await onJoinRoom({ roomCode: trimmedCode, playerName: trimmedName });
        if (!result.ok) {
            setError(result.error);
            setIsPending(false);
            return;
        }
        localStorage.setItem(NAME_KEY, trimmedName);
        // leaving room shouldn't prefill the old code
        history.replaceState(null, '', location.pathname);
    }

    return (
        <section className={styles.screen}>
            <div className={styles.card}>
                <Card card={SHOWCASE_CARD} />
            </div>

            <div className={styles.panel}>
                <h1 className={styles.logo}>32deck</h1>

                <section className={styles.island}>
                    <label className={styles.field}>
                        <span className={styles.heading}>your name</span>
                        <input
                            className={styles.input}
                            value={name}
                            maxLength={MAX_NAME_LENGTH}
                            onChange={(e) => setName(e.target.value)}
                        />
                    </label>
                </section>

                <section className={styles.island}>
                    <div className={styles.joinRow}>
                        <label className={styles.field}>
                            room code
                            <input
                                className={styles.input}
                                value={roomCode}
                                maxLength={ROOM_CODE_LENGTH}
                                onChange={(e) => setRoomCode(e.target.value)}
                            />
                        </label>
                        <Button
                            onClick={handleJoinRoom}
                            disabled={isPending || !hasName || roomCode.length === 0}
                        >
                            join room
                        </Button>
                    </div>
                    <p className={styles.or}>or</p>
                    <Button onClick={handleCreateRoom} disabled={isPending || !hasName}>
                        create room
                    </Button>
                </section>

                {error !== null && (
                    <p role="alert" className={styles.error}>
                        {error}
                    </p>
                )}
            </div>
        </section>
    );
}
