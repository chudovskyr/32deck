import type { Move } from './engine.ts';
import type { PlayerView } from './game.ts';
import type { Result } from './result.ts';

export interface RoomView {
    roomCode: string;
    myId: string;
    ownerId: string;
    players: {
        id: string;
        name: string;
        online: boolean;
    }[];
}

export interface OnlineState {
    room: RoomView;
    game: PlayerView | null;
}

export interface JoinRoomPayload {
    roomCode: string;
    playerName: string;
}

// Socket.IO acknowledgement
type Acknowledgement = (result: Result) => void;

export interface ClientToServerEvents {
    echo: (text: string, callback: (reply: string) => void) => void;

    createRoom: (ownerName: string, callback: Acknowledgement) => void;

    joinRoom: (payload: JoinRoomPayload, callback: Acknowledgement) => void;

    startGame: (callback: Acknowledgement) => void;

    returnToRoom: (callback: Acknowledgement) => void;

    leaveRoom: (callback: Acknowledgement) => void;

    startNextRound: (callback: Acknowledgement) => void;

    move: (move: Move, callback: Acknowledgement) => void;
}

export interface ServerToClientEvents {
    stateUpdated: (state: OnlineState | null) => void;

    session: (token: string) => void;

    connectionReplaced: () => void;
}
