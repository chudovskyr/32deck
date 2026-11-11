import type { Move } from './engine.ts';
import type { Result } from './result.ts';

// Socket.IO acknowledgement
type Acknowledgement<Data extends object = object> = (result: Result<Data>) => void;

export interface ClientToServerEvents {
    echo: (text: string, callback: (reply: string) => void) => void;

    createRoom: (ownerName: string, callback: Acknowledgement<{ roomCode: string }>) => void;

    joinRoom: (roomCode: string, playerName: string, callback: Acknowledgement) => void;

    startGame: (callback: Acknowledgement) => void;

    move: (move: Move, callback: Acknowledgement) => void;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ServerToClientEvents {}
