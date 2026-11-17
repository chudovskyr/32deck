import { useState } from 'react';
import { MIN_PLAYERS } from '../game';
import type { Result } from '../result';
import type { RoomView } from '../socketEvents';

type Props = {
    room: RoomView;
    onStartGame: () => Promise<Result>;
    onLeave: () => void;
};

export function RoomScreen({ room, onStartGame, onLeave }: Props) {
    const { roomCode, myId, ownerId, players } = room;
    const [error, setError] = useState<string | null>(null);
    const [isPending, setIsPending] = useState(false);

    const isOwner = myId === ownerId;
    const ownerName = players.find(({ id }) => id === ownerId)?.name;

    async function handleStartGame() {
        setError(null);
        setIsPending(true);
        const result = await onStartGame();
        setIsPending(false);
        if (!result.ok) {
            setError(result.error);
        }
    }

    return (
        <>
            <h1>32deck</h1>
            <h2>players</h2>
            <ul>
                {players.map(({ id, name }) => (
                    <li key={id}>
                        {name}
                        {id === myId && ' (me)'}
                        {id === ownerId && ' (owner)'}
                    </li>
                ))}
            </ul>

            <div>
                room code: <strong>{roomCode}</strong>{' '}
                <button onClick={() => navigator.clipboard.writeText(roomCode)}>copy</button>
            </div>

            {isOwner ? (
                <button
                    onClick={handleStartGame}
                    disabled={isPending || players.length < MIN_PLAYERS}
                >
                    start game
                </button>
            ) : (
                <p>waiting for {ownerName} to start the game</p>
            )}
            {error !== null && <p role="alert">error: {error}</p>}

            <button onClick={onLeave}>leave</button>
        </>
    );
}
