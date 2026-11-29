import { useState } from 'react';
import { MAX_NAME_LENGTH, ROOM_CODE_LENGTH } from '../../shared/constants';
import type { Result } from '../../shared/result';
import type { JoinRoomPayload } from '../../shared/socketEvents';
import { Button } from './Button';
import { MenuScreenLayout } from './MenuScreenLayout';
import styles from './StartScreen.module.css';

type Props = {
    onJoinRoom: (payload: JoinRoomPayload) => Promise<Result>;
    onCreateRoom: (name: string) => Promise<Result>;
};

export function StartScreen({ onJoinRoom, onCreateRoom }: Props) {
    const [name, setName] = useState('');
    const [roomCode, setRoomCode] = useState(
        () => new URLSearchParams(location.search).get('room') ?? '',
    );
    const [error, setError] = useState<string | null>(null);
    const [isPending, setIsPending] = useState(false);

    async function handleCreateRoom() {
        setError(null);
        const trimmedName = name.trim();
        if (!trimmedName.length) {
            setError("name can't be empty");
            return;
        }
        setIsPending(true);
        const result = await onCreateRoom(trimmedName);
        if (!result.ok) {
            setIsPending(false);
            setError(result.error);
        }
    }

    async function handleJoinRoom() {
        setError(null);
        const trimmedName = name.trim();
        if (!trimmedName.length) {
            setError("name can't be empty");
            return;
        }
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
        }
    }

    return (
        <MenuScreenLayout>
            <label className={styles.field}>
                your name
                <input
                    className={styles.input}
                    value={name}
                    maxLength={MAX_NAME_LENGTH}
                    onChange={(e) => setName(e.target.value)}
                />
            </label>
            <Button onClick={handleCreateRoom} disabled={isPending}>
                create room
            </Button>
            <p className={styles.or}>or</p>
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
                <Button onClick={handleJoinRoom} disabled={isPending || roomCode.length === 0}>
                    join room
                </Button>
            </div>
            {error !== null && (
                <p role="alert" className={styles.error}>
                    {error}
                </p>
            )}
        </MenuScreenLayout>
    );
}
