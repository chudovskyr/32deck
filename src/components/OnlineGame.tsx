import { useTransition } from 'react';
import { toast } from 'sonner';
import type { Move } from '../../shared/game';
import { useOnlineGame } from '../hooks/useOnlineGame';
import { ConnectionBanner } from './ConnectionBanner';
import { PlayerScreen } from './PlayerScreen';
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
        setRules,
    } = useOnlineGame();

    function handleMove(move: Move) {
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

    function getScreen() {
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

        return (
            <PlayerScreen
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

    if (status === 'replaced') {
        return <p>this game is open in another tab</p>;
    }

    return (
        <>
            <ConnectionBanner status={status} />
            {getScreen()}
        </>
    );
}
