import { useOptimistic, useState, useTransition } from 'react';
import { GAMES, isSameRules, type GameRules, type GameType } from '../../shared/games';
import type { Result } from '../../shared/result';
import type { RoomView } from '../../shared/socketEvents';
import { useTemporaryHighlight } from '../hooks/useTemporaryHighlight';
import { Button } from './Button';
import { Island } from './Island';
import { MenuScreenLayout } from './MenuScreenLayout';
import { RulesForm } from './RulesForm';
import { Select } from './Select';
import { Tag } from './Tag';
import styles from './RoomScreen.module.css';
import { toast } from 'sonner';

type Props = {
    room: RoomView;
    onStartGame: () => Promise<Result>;
    onAddBot: () => Promise<Result>;
    onRemoveBot: (botId: string) => Promise<Result>;
    onSetGameType: (gameType: GameType) => Promise<Result>;
    onSetRules: (rules: GameRules) => Promise<Result>;
    onLeave: () => void;
    isLeaving?: boolean;
};

export function RoomScreen({
    room,
    onStartGame,
    onAddBot,
    onRemoveBot,
    onSetGameType,
    onSetRules,
    onLeave,
    isLeaving = false,
}: Props) {
    const { roomCode, myId, ownerId, gameType, rules, players } = room;
    const { minPlayers, maxPlayers } = GAMES[gameType];
    const [isPending, startTransition] = useTransition();
    const [optimisticGameType, setOptimisticGameType] = useOptimistic(gameType);
    const [optimisticRules, setOptimisticRules] = useOptimistic(rules);
    const [prevGameType, setPrevGameType] = useState(gameType);
    const [prevRules, setPrevRules] = useState(rules);

    const [gameHighlightId, showGameHighlight] = useTemporaryHighlight(2000);
    const [rulesHighlightId, showRulesHighlight] = useTemporaryHighlight(2000);
    const [copiedHighlightId, showCopiedHighlight] = useTemporaryHighlight(2000);

    const isOwner = myId === ownerId;
    const isGameChanging = optimisticGameType !== gameType;

    if (gameType !== prevGameType) {
        setPrevGameType(gameType);
        if (isOwner) {
            showGameHighlight();
        }
    }

    if (!isSameRules(rules, prevRules)) {
        setPrevRules(rules);
        if (isOwner) {
            showRulesHighlight();
        }
    }

    const ownerName = players.find(({ id }) => id === ownerId)?.name;

    async function handleCopy() {
        try {
            const inviteLink = `${location.origin}${location.pathname}?room=${roomCode}`;
            await navigator.clipboard.writeText(inviteLink);
            showCopiedHighlight();
        } catch {
            toast.error("couldn't copy the link");
        }
    }

    function runAction(action: () => Promise<Result>) {
        startTransition(async () => {
            const result = await action();
            if (!result.ok) {
                toast.error(result.error);
            }
        });
    }

    function handleGameChange(newGameType: GameType) {
        runAction(() => {
            setOptimisticGameType(newGameType);
            return onSetGameType(newGameType);
        });
    }

    function handleRulesChange(newRules: GameRules) {
        runAction(() => {
            setOptimisticRules(newRules);
            return onSetRules(newRules);
        });
    }

    function getRulesForm() {
        switch (gameType) {
            case 'mauMau':
                return (
                    <RulesForm
                        rules={optimisticRules}
                        disabled={!isOwner || isGameChanging}
                        onChange={handleRulesChange}
                    />
                );
            default:
                return <p className={styles.message}>no rules to change</p>;
        }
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
                                game
                                {gameHighlightId !== null && (
                                    <Tag key={gameHighlightId} variant="temporary">
                                        set!
                                    </Tag>
                                )}
                            </>
                        }
                    >
                        <div className={styles.game}>
                            <Select
                                aria-label="game"
                                value={optimisticGameType}
                                disabled={!isOwner}
                                onChange={(e) => handleGameChange(e.target.value as GameType)}
                            >
                                {Object.entries(GAMES).map(
                                    ([gameType, { name, minPlayers, maxPlayers }]) => (
                                        <option key={gameType} value={gameType}>
                                            {`${name} (${minPlayers}-${maxPlayers} players)`}
                                        </option>
                                    ),
                                )}
                            </Select>
                        </div>
                        <a
                            className={styles.addGame}
                            href="https://github.com/chudovskyr/32deck#adding-a-game"
                            target="_blank"
                            rel="noreferrer"
                        >
                            add your own game
                        </a>
                    </Island>

                    <Island
                        key={gameType}
                        heading={
                            <>
                                rules
                                {rulesHighlightId !== null && (
                                    <Tag key={rulesHighlightId} variant="temporary">
                                        set!
                                    </Tag>
                                )}
                            </>
                        }
                    >
                        {getRulesForm()}
                    </Island>
                </div>

                <div className={styles.column}>
                    <Island
                        heading={
                            <>
                                room code
                                {copiedHighlightId !== null && (
                                    <Tag key={copiedHighlightId} variant="temporary">
                                        copied!
                                    </Tag>
                                )}
                            </>
                        }
                    >
                        <div className={styles.codeRow}>
                            <strong className={styles.code}>{roomCode}</strong>
                            <Button onClick={handleCopy}>copy invite link</Button>
                        </div>
                    </Island>

                    <Island heading="players">
                        <ul className={styles.players}>
                            {players.map(({ id, name, isBot }) => (
                                <li key={id} className={styles.player}>
                                    <span className={styles.name}>{name}</span>
                                    {id === myId && <Tag variant="me">me</Tag>}
                                    {id === ownerId && <Tag>owner</Tag>}
                                    {isBot && <Tag variant="bot">bot</Tag>}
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
                            {Array.from({ length: maxPlayers - players.length }, (_, i) => (
                                <li key={`empty-${i}`} className={styles.player} aria-hidden />
                            ))}
                        </ul>
                        {isOwner && (
                            <Button
                                onClick={() => runAction(onAddBot)}
                                disabled={players.length >= maxPlayers}
                            >
                                add bot
                            </Button>
                        )}
                    </Island>

                    {isOwner ? (
                        <Button
                            className={styles.startButton}
                            onClick={() => runAction(onStartGame)}
                            disabled={isPending || players.length < minPlayers}
                        >
                            start game
                        </Button>
                    ) : (
                        <Island>
                            <p className={styles.message}>
                                waiting for {ownerName} to start the game
                            </p>
                        </Island>
                    )}
                </div>
            </div>
        </MenuScreenLayout>
    );
}
