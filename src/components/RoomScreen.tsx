import { useOptimistic, useState, useTransition } from 'react';
import { MAX_PLAYERS, MIN_PLAYERS } from '../../shared/game';
import type { Result } from '../../shared/result';
import { isSameRules, type Rules } from '../../shared/rules';
import type { RoomView } from '../../shared/socketEvents';
import { useTemporaryTag } from '../hooks/useTemporaryTag';
import { Button } from './Button';
import { Island } from './Island';
import { MenuScreenLayout } from './MenuScreenLayout';
import { RulesForm } from './RulesForm';
import styles from './RoomScreen.module.css';
import { toast } from 'sonner';

type Props = {
    room: RoomView;
    onStartGame: () => Promise<Result>;
    onAddBot: () => Promise<Result>;
    onRemoveBot: (botId: string) => Promise<Result>;
    onSetRules: (rules: Rules) => Promise<Result>;
    onLeave: () => void;
    isLeaving?: boolean;
};

export function RoomScreen({
    room,
    onStartGame,
    onAddBot,
    onRemoveBot,
    onSetRules,
    onLeave,
    isLeaving = false,
}: Props) {
    const { roomCode, myId, ownerId, rules, players } = room;
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const [optimisticRules, setOptimisticRules] = useOptimistic(rules);
    const [prevRules, setPrevRules] = useState(rules);
    const [rulesTagId, showRulesTag] = useTemporaryTag(2000);
    const [copiedTagId, showCopiedTag] = useTemporaryTag(2000);

    if (!isSameRules(rules, prevRules)) {
        setPrevRules(rules);
        showRulesTag();
    }

    const isOwner = myId === ownerId;
    const ownerName = players.find(({ id }) => id === ownerId)?.name;

    async function handleCopy() {
        try {
            const inviteLink = `${location.origin}${location.pathname}?room=${roomCode}`;
            await navigator.clipboard.writeText(inviteLink);
            showCopiedTag();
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

    function handleChange(newRules: Rules) {
        runAction(() => {
            setOptimisticRules(newRules);
            return onSetRules(newRules);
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
            <div className={styles.columns}>
                <div className={styles.column}>
                    <Island
                        heading={
                            <>
                                room code
                                {copiedTagId !== null && (
                                    <span
                                        key={copiedTagId}
                                        className={styles.tag}
                                        data-variant="temporary"
                                    >
                                        copied!
                                    </span>
                                )}
                            </>
                        }
                    >
                        <div className={styles.codeRow}>
                            <strong className={styles.code}>{roomCode}</strong>
                            <Button onClick={handleCopy}>copy invite link</Button>
                        </div>
                    </Island>

                    <Island
                        heading={
                            <>
                                rules
                                {rulesTagId !== null && (
                                    <span
                                        key={rulesTagId}
                                        className={styles.tag}
                                        data-variant="temporary"
                                    >
                                        set!
                                    </span>
                                )}
                            </>
                        }
                    >
                        <RulesForm
                            rules={optimisticRules}
                            disabled={!isOwner}
                            onChange={handleChange}
                        />
                    </Island>
                </div>

                <div className={styles.column}>
                    <Island heading="players">
                        <ul className={styles.players}>
                            {players.map(({ id, name, isBot }) => (
                                <li key={id} className={styles.player}>
                                    <span>{name}</span>
                                    {id === myId && (
                                        <span className={styles.tag} data-variant="me">
                                            me
                                        </span>
                                    )}
                                    {id === ownerId && <span className={styles.tag}>owner</span>}
                                    {isBot && (
                                        <span className={styles.tag} data-variant="bot">
                                            bot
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
                            {/* empty seats to keep the table height */}
                            {Array.from({ length: MAX_PLAYERS - players.length }, (_, i) => (
                                <li key={`empty-${i}`} className={styles.player} aria-hidden />
                            ))}
                        </ul>
                        {isOwner && (
                            <Button
                                onClick={() => runAction(onAddBot)}
                                disabled={isPending || players.length >= MAX_PLAYERS}
                            >
                                add bot
                            </Button>
                        )}
                    </Island>

                    {isOwner ? (
                        <Button
                            className={styles.startButton}
                            onClick={() => runAction(onStartGame)}
                            disabled={isPending || players.length < MIN_PLAYERS}
                        >
                            start game
                        </Button>
                    ) : (
                        <Island>
                            <p className={styles.waiting}>
                                waiting for {ownerName} to start the game
                            </p>
                        </Island>
                    )}
                    {error !== null && (
                        <p role="alert" className={styles.error}>
                            {error}
                        </p>
                    )}
                </div>
            </div>
        </MenuScreenLayout>
    );
}
