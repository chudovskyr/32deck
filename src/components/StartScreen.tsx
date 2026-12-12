import { useState, useTransition, type PointerEvent } from 'react';
import { toast } from 'sonner';
import { MAX_NAME_LENGTH, ROOM_CODE_LENGTH } from '../../shared/constants';
import type { Card as CardType } from '../../shared/deck';
import type { Result } from '../../shared/result';
import type { JoinRoomPayload } from '../../shared/socketEvents';
import { Button } from './Button';
import { Card } from './Card';
import { Island } from './Island';
import { Logo } from './Logo';
import styles from './StartScreen.module.css';

const NAME_KEY = 'playerName';

const SHOWCASE_CARD: CardType = { id: 'hearts-7', suit: 'hearts', rank: '7' };
const MAX_TILT_DEG = 30;

function tiltTowardsPointer(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    e.currentTarget.style.setProperty('--ry', `${x * MAX_TILT_DEG}deg`);
    e.currentTarget.style.setProperty('--rx', `${-y * MAX_TILT_DEG}deg`);
}

function resetTilt(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.style.removeProperty('--rx');
    e.currentTarget.style.removeProperty('--ry');
}

type Props = {
    onJoinRoom: (payload: JoinRoomPayload) => Promise<Result>;
    onCreateRoom: (name: string) => Promise<Result>;
};

export function StartScreen({ onJoinRoom, onCreateRoom }: Props) {
    const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '');
    const [roomCode, setRoomCode] = useState(
        () => new URLSearchParams(location.search).get('room') ?? '',
    );
    const [isPending, startTransition] = useTransition();

    const hasName = name.trim().length > 0;

    function handleCreateRoom() {
        const trimmedName = name.trim();
        startTransition(async () => {
            const result = await onCreateRoom(trimmedName);
            if (!result.ok) {
                toast.error(result.error);
                return;
            }
            localStorage.setItem(NAME_KEY, trimmedName);
        });
    }

    function handleJoinRoom() {
        const trimmedName = name.trim();
        const trimmedCode = roomCode.trim();
        if (trimmedCode.length !== ROOM_CODE_LENGTH) {
            toast.error(`room code needs to have ${ROOM_CODE_LENGTH} characters`);
            return;
        }
        startTransition(async () => {
            const result = await onJoinRoom({ roomCode: trimmedCode, playerName: trimmedName });
            if (!result.ok) {
                toast.error(result.error);
                return;
            }
            localStorage.setItem(NAME_KEY, trimmedName);
            // leaving room shouldn't prefill the old code
            history.replaceState(null, '', location.pathname);
        });
    }

    return (
        <section className={styles.screen}>
            <div
                className={styles.card}
                onPointerMove={tiltTowardsPointer}
                onPointerLeave={resetTilt}
            >
                <Card card={SHOWCASE_CARD} />
            </div>

            <div className={styles.content}>
                <Logo pop />

                <div className={styles.islands}>
                    <Island heading="your name">
                        <input
                            className={styles.input}
                            aria-label="your name"
                            value={name}
                            maxLength={MAX_NAME_LENGTH}
                            onChange={(e) => setName(e.target.value)}
                        />
                    </Island>

                    <Island heading="join or create a room">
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
                    </Island>
                </div>
            </div>
        </section>
    );
}
