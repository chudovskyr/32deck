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
        isBot: boolean;
    }[];
}

export interface TurnTimer {
    endsInMs: number;
    totalMs: number;
}

export interface OnlineState {
    room: RoomView;
    game: PlayerView | null;
    turnTimer: TurnTimer | null;
}

export interface CreateRoomPayload {
    playerName: string;
}

export interface JoinRoomPayload {
    roomCode: string;
    playerName: string;
}

export interface RemoveBotPayload {
    botId: string;
}

// Socket.IO acknowledgement
type Acknowledgement = (result: Result) => void;

export interface ClientToServerEvents {
    echo: (text: string, ack: (reply: string) => void) => void;

    createRoom: (payload: CreateRoomPayload, ack: Acknowledgement) => void;

    joinRoom: (payload: JoinRoomPayload, ack: Acknowledgement) => void;

    startGame: (ack: Acknowledgement) => void;

    returnToRoom: (ack: Acknowledgement) => void;

    leaveRoom: (ack: Acknowledgement) => void;

    startNextRound: (ack: Acknowledgement) => void;

    move: (move: Move, ack: Acknowledgement) => void;

    addBot: (ack: Acknowledgement) => void;

    removeBot: (payload: RemoveBotPayload, ack: Acknowledgement) => void;
}

export interface ServerToClientEvents {
    stateUpdated: (state: OnlineState | null) => void;

    session: (token: string) => void;

    connectionReplaced: () => void;
}
