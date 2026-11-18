import { useState } from 'react';
import type { Result } from '../result';
import type { JoinRoomPayload } from '../socketEvents';
import { Button } from './Button';

type Props = {
    onJoinRoom: (payload: JoinRoomPayload) => Promise<Result>;
    onCreateRoom: (name: string) => Promise<Result>;
};

export function StartScreen({ onJoinRoom, onCreateRoom }: Props) {
    const [name, setName] = useState('');
    const [roomCode, setRoomCode] = useState('');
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
        if (trimmedCode.length !== 6) {
            setError('room code needs to have 6 characters');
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
        <>
            <h1>32deck</h1>
            <label>
                your name
                <input value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <hr />
            <Button onClick={handleCreateRoom} disabled={isPending}>
                create room
            </Button>
            <p>or</p>
            <div>
                <label>
                    room code
                    <input
                        value={roomCode}
                        maxLength={6}
                        onChange={(e) => setRoomCode(e.target.value)}
                    />
                </label>
                <Button onClick={handleJoinRoom} disabled={isPending || roomCode.length === 0}>
                    join room
                </Button>
            </div>
            {error !== null && <p role="alert">error: {error}</p>}
        </>
    );
}
