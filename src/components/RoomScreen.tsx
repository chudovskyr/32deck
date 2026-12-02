import { useEffect, useState, useTransition } from 'react';
import { MAX_PLAYERS, MIN_PLAYERS } from '../../shared/game';
import type { Result } from '../../shared/result';
import type { RoomView } from '../../shared/socketEvents';
import { Button } from './Button';
import { MenuScreenLayout } from './MenuScreenLayout';
import styles from './RoomScreen.module.css';
import { toast } from 'sonner';

type Props = {
    room: RoomView;
    onStartGame: () => Promise<Result>;
    onAddBot: () => Promise<Result>;
    onRemoveBot: (botId: string) => Promise<Result>;
    onLeave: () => void;
    isLeaving?: boolean;
};

export function RoomScreen({
    room,
    onStartGame,
    onAddBot,
    onRemoveBot,
    onLeave,
    isLeaving = false,
}: Props) {
    const { roomCode, myId, ownerId, players } = room;
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const [isCopied, setIsCopied] = useState(false);

    useEffect(() => {
        if (!isCopied) {
            return;
        }
        const timeoutId = setTimeout(() => setIsCopied(false), 2000);
        return () => clearTimeout(timeoutId);
    }, [isCopied]);

    const isOwner = myId === ownerId;
    const ownerName = players.find(({ id }) => id === ownerId)?.name;

    async function handleCopy() {
        try {
            const inviteLink = `${location.origin}${location.pathname}?room=${roomCode}`;
            await navigator.clipboard.writeText(inviteLink);
            setIsCopied(true);
        } catch {
            toast.error("couldn't copy the link");
        }
    }

    function runAction(action: () => Promise<Result>) {
        setError(null);
        startTransition(async () => {
            const result = await action();
            if (!result.ok) {
                setError(result.error);
            }
        });
    }

    return (
        <MenuScreenLayout
            action={
                <Button variant="danger" onClick={onLeave} disabled={isLeaving}>
                    leave
                </Button>
            }
        >
            <section className={styles.island}>
                <h2 className={styles.heading}>room code</h2>
                <div className={styles.codeRow}>
                    <strong className={styles.code}>{roomCode}</strong>
                    <Button onClick={handleCopy}>
                        {isCopied ? 'copied!' : 'copy invite link'}
                    </Button>
                </div>
            </section>

            <section className={styles.island}>
                <h2 className={styles.heading}>players</h2>
                <ul>
                    {players.map(({ id, name, isBot }) => (
                        <li key={id} className={styles.player}>
                            {name}
                            {isBot && <span className={styles.pill}>bot</span>}
                            {id === ownerId && <span className={styles.pill}>owner</span>}
                            {id === myId && (
                                <span className={styles.pill} data-variant="me">
                                    me
                                </span>
                            )}
                            {isOwner && isBot && (
                                <Button
                                    variant="danger"
                                    className={styles.removeBot}
                                    onClick={() => runAction(() => onRemoveBot(id))}
                                    disabled={isPending}
                                    aria-label={`remove ${name}`}
                                >
                                    remove
                                </Button>
                            )}
                        </li>
                    ))}
                </ul>

                {isOwner ? (
                    <>
                        <Button
                            onClick={() => runAction(onAddBot)}
                            disabled={isPending || players.length >= MAX_PLAYERS}
                        >
                            add bot
                        </Button>
                        <Button
                            onClick={() => runAction(onStartGame)}
                            disabled={isPending || players.length < MIN_PLAYERS}
                        >
                            start game
                        </Button>
                    </>
                ) : (
                    <p className={styles.waiting}>waiting for {ownerName} to start the game</p>
                )}
                {error !== null && (
                    <p role="alert" className={styles.error}>
                        {error}
                    </p>
                )}
            </section>
        </MenuScreenLayout>
    );
}
