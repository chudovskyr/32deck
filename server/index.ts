import { Server } from 'socket.io';
import type { Result } from '../src/result.ts';
import type { ClientToServerEvents, ServerToClientEvents } from '../src/socketEvents.ts';
import {
    createRoom,
    findSocketSeat,
    getOnlineState,
    joinRoom,
    nextRound,
    playMove,
    removeSeat,
    rejoinSeat,
    returnToRoom,
    setOffline,
    startGame,
    type Room,
    type Seat,
} from './rooms.ts';

const port = Number(process.env.PORT ?? 3001);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(port, {
    cors: { origin: 'http://localhost:5173' },
});

function emitState(room: Room) {
    room.players.forEach((player) => {
        if (player.socketId !== null) {
            io.to(player.socketId).emit('stateUpdated', getOnlineState(room, player));
        }
    });
}

function handleSafely<Data extends object>(
    callback: (result: Result<Data>) => void,
    handle: () => Result<Data>,
) {
    if (typeof callback !== 'function') {
        return;
    }

    let result: Result<Data>;
    try {
        result = handle();
    } catch (error) {
        console.error(error);
        result = { ok: false, error: 'Server error' };
    }

    callback(result);
}

function isValidToken(sentToken: unknown): sentToken is string {
    return typeof sentToken === 'string' && sentToken.length === 36;
}

function createToken() {
    return crypto.randomUUID();
}

io.on('connection', (socket) => {
    const { token: sentToken } = socket.handshake.auth;
    // this token is valid throughout the whole life of this connection
    const token = isValidToken(sentToken) ? sentToken : createToken();
    if (sentToken !== token) {
        socket.emit('session', token);
    }

    try {
        const rejoined = rejoinSeat(token, socket.id);
        if (rejoined) {
            const { seat, oldSocketId } = rejoined;
            if (oldSocketId) {
                io.to(oldSocketId).emit('connectionReplaced');
                io.to(oldSocketId).disconnectSockets();
            }
            emitState(seat.room);
        } else {
            socket.emit('stateUpdated', null);
        }
    } catch (error) {
        console.error(error);
    }

    function handleSeatAction(callback: (result: Result) => void, action: (seat: Seat) => Result) {
        handleSafely(callback, () => {
            const seat = findSocketSeat(token, socket.id);
            if (!seat) {
                return { ok: false, error: 'Not in a room' };
            }
            const result = action(seat);
            if (result.ok) {
                emitState(seat.room);
            }
            return result;
        });
    }

    socket.on('echo', (text, callback) => {
        if (typeof callback === 'function') {
            callback(text);
        }
    });

    socket.on('createRoom', (ownerName, callback) => {
        handleSafely(callback, () => {
            const result = createRoom({
                name: ownerName,
                socketId: socket.id,
                token,
            });
            if (!result.ok) {
                return result;
            }
            emitState(result.seat.room);
            return { ok: true };
        });
    });

    socket.on('joinRoom', ({ roomCode, playerName }, callback) => {
        handleSafely(callback, () => {
            const result = joinRoom(roomCode.toLowerCase(), {
                name: playerName,
                socketId: socket.id,
                token,
            });
            if (!result.ok) {
                return result;
            }
            emitState(result.seat.room);
            return { ok: true };
        });
    });

    socket.on('startGame', (callback) => handleSeatAction(callback, startGame));

    socket.on('move', (move, callback) =>
        handleSeatAction(callback, (seat) => playMove(seat, move)),
    );

    socket.on('startNextRound', (callback) => handleSeatAction(callback, nextRound));

    // return to room after the game
    socket.on('returnToRoom', (callback) => handleSeatAction(callback, returnToRoom));

    socket.on('leaveRoom', (callback) =>
        handleSeatAction(callback, (seat) => {
            removeSeat(seat);
            socket.emit('stateUpdated', null);
            return { ok: true };
        }),
    );

    socket.on('disconnect', () => {
        try {
            const seat = findSocketSeat(token, socket.id);
            if (!seat) {
                return;
            }

            if (seat.room.game) {
                setOffline(seat, () => emitState(seat.room));
            } else {
                removeSeat(seat);
            }
            emitState(seat.room);
        } catch (error) {
            console.error(error);
        }
    });
});

console.log(`✅ server on port ${port} 🫡`);
