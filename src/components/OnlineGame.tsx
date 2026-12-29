import { useTransition, type ReactElement } from 'react';
import { toast } from 'sonner';
import type { GameMove } from '../../shared/games/games';
import { useOnlineGame } from '../hooks/useOnlineGame';
import { Background } from './Background';
import { Button } from './Button';
import { ConnectionBanner } from './ConnectionBanner';
import { Island } from './Island';
import { MenuScreenLayout } from './MenuScreenLayout';
import { MauMauScreen } from './MauMauScreen';
import { RoomScreen } from './RoomScreen';
import { StartScreen } from './StartScreen';

export function OnlineGame() {
    const [isPending, startTransition] = useTransition();

    const {
        room,
        game,
        turnTimer,
        status,
        createRoom,
        joinRoom,
        startGame,
        makeMove,
        startNextRound,
        returnToRoom,
        leaveRoom,
        addBot,
        removeBot,
        setGameType,
        setRules,
    } = useOnlineGame();

    function handleMove(move: GameMove) {
        startTransition(async () => {
            const result = await makeMove(move);
            if (!result.ok) {
                console.warn(result.error);
                toast.error(result.error);
            }
        });
    }

    function handleNextRound() {
        startTransition(async () => {
            const result = await startNextRound();
            if (!result.ok) {
                console.warn(result.error);
                toast.error(result.error);
            }
        });
    }

    function handlePlayAgain() {
        startTransition(async () => {
            const result = await returnToRoom();
            if (!result.ok) {
                console.warn(result.error);
                toast.error(result.error);
            }
        });
    }

    function handleLeave() {
        if (game && !window.confirm('Leave the game?')) {
            return;
        }
        startTransition(async () => {
            const result = await leaveRoom();
            if (!result.ok) {
                console.warn(result.error);
                toast.error(result.error);
            }
        });
    }

    function getScreen(): ReactElement {
        if (!room) {
            return <StartScreen onCreateRoom={createRoom} onJoinRoom={joinRoom} />;
        }
        if (!game) {
            return (
                <RoomScreen
                    room={room}
                    onStartGame={startGame}
                    onAddBot={addBot}
                    onRemoveBot={removeBot}
                    onSetGameType={setGameType}
                    onSetRules={setRules}
                    onLeave={handleLeave}
                    isLeaving={isPending}
                />
            );
        }

        const offlinePlayerIds = room.players
            .filter((player) => !player.online)
            .map((player) => player.id);
        const botIds = room.players.filter((player) => player.isBot).map((player) => player.id);

        switch (room.gameType) {
            case 'mauMau':
                return (
                    <MauMauScreen
                        playerView={game}
                        roomCode={room.roomCode}
                        offlinePlayerIds={offlinePlayerIds}
                        botIds={botIds}
                        turnTimer={turnTimer}
                        isPending={isPending}
                        onMove={handleMove}
                        onNextRound={handleNextRound}
                        onPlayAgain={handlePlayAgain}
                        onLeave={handleLeave}
                    />
                );
        }
    }

    if (status === 'replaced') {
        return (
            <MenuScreenLayout>
                <Island>
                    <p>this game is open in another tab</p>
                    <Button onClick={() => location.reload()}>play here instead</Button>
                </Island>
            </MenuScreenLayout>
        );
    }

    return (
        <>
            <Background paused={game !== null} />
            <ConnectionBanner status={status} />
            {getScreen()}
        </>
    );
}
