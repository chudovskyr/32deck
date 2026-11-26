import { toast } from 'sonner';
import type { Move } from '../game';
import { useOnlineGame } from '../hooks/useOnlineGame';
import { ConnectionBanner } from './ConnectionBanner';
import { PlayerScreen } from './PlayerScreen';
import { RoomScreen } from './RoomScreen';
import { StartScreen } from './StartScreen';

export function OnlineGame() {
    const {
        room,
        game,
        status,
        createRoom,
        joinRoom,
        startGame,
        makeMove,
        startNextRound,
        returnToRoom,
        leaveRoom,
    } = useOnlineGame();

    async function handleMove(move: Move) {
        const result = await makeMove(move);
        if (!result.ok) {
            console.warn(result.error);
            toast.error(result.error);
        }
    }

    async function handleNextRound() {
        const result = await startNextRound();
        if (!result.ok) {
            console.warn(result.error);
            toast.error(result.error);
        }
    }

    async function handlePlayAgain() {
        const result = await returnToRoom();
        if (!result.ok) {
            console.warn(result.error);
            toast.error(result.error);
        }
    }

    async function handleLeave() {
        if (game && !window.confirm('Leave the game?')) {
            return;
        }
        const result = await leaveRoom();
        if (!result.ok) {
            console.warn(result.error);
            toast.error(result.error);
        }
    }

    function getScreen() {
        if (!room) {
            return <StartScreen onCreateRoom={createRoom} onJoinRoom={joinRoom} />;
        }
        if (!game) {
            return <RoomScreen room={room} onStartGame={startGame} onLeave={handleLeave} />;
        }

        const offlinePlayerIds = room.players
            .filter((player) => !player.online)
            .map((player) => player.id);

        return (
            <PlayerScreen
                playerView={game}
                roomCode={room.roomCode}
                offlinePlayerIds={offlinePlayerIds}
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
