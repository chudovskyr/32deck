import { randomUUID } from 'node:crypto';
import { Server } from 'socket.io';
import type { Result } from '../shared/result.ts';
import type { ClientToServerEvents, ServerToClientEvents } from '../shared/socketEvents.ts';
import {
    addBot,
    createRoom,
    findSocketSeat,
    getOnlineState,
    joinRoom,
    nextRound,
    playMove,
    removeBot,
    removeSeat,
    rejoinSeat,
    returnToRoom,
    setOffline,
    startGame,
    syncTurnTimer,
    type Room,
    type Seat,
} from './rooms.ts';
import {
    joinRoomSchema,
    moveSchema,
    playerIdSchema,
    playerNameSchema,
    tokenSchema,
} from './schemas.ts';

const port = Number(process.env.PORT ?? 3001);
const clientOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';
const io = new Server<ClientToServerEvents, ServerToClientEvents>(port, {
    cors: { origin: clientOrigin },
    maxHttpBufferSize: 10_000,
});

// called after every change
function emitState(room: Room) {
    syncTurnTimer(room, () => emitState(room));
    room.players.forEach((player) => {
        if (player.socketId !== null) {
            io.to(player.socketId).emit('stateUpdated', getOnlineState(room, player));
        }
    });
}

function handleSafely<Data extends object>(
    ack: (result: Result<Data>) => void,
    handle: () => Result<Data>,
) {
    if (typeof ack !== 'function') {
        return;
    }

    let result: Result<Data>;
    try {
        result = handle();
    } catch (error) {
        console.error(error);
        result = { ok: false, error: 'Server error' };
    }

    ack(result);
}

function createToken() {
    return randomUUID();
}

io.on('connection', (socket) => {
    const { token: sentToken } = socket.handshake.auth;
    // this token is valid throughout the whole life of this connection
    const token = tokenSchema.validate(sentToken) ? sentToken : createToken();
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

    function handleSeatAction(ack: (result: Result) => void, action: (seat: Seat) => Result) {
        handleSafely(ack, () => {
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

    socket.on('echo', (text, ack) => {
        if (typeof ack === 'function') {
            ack(text);
        }
    });

    socket.on('createRoom', (ownerName, ack) => {
        handleSafely(ack, () => {
            const parsed = playerNameSchema.safeParse(ownerName);
            if (!parsed.success) {
                return { ok: false, error: 'Invalid name' };
            }
            const result = createRoom({
                name: parsed.data,
                socketId: socket.id,
                token,
                isBot: false,
            });
            if (!result.ok) {
                return result;
            }
            emitState(result.seat.room);
            return { ok: true };
        });
    });

    socket.on('joinRoom', (payload, ack) => {
        handleSafely(ack, () => {
            const parsed = joinRoomSchema.safeParse(payload);
            if (!parsed.success) {
                return { ok: false, error: 'Invalid room code or name' };
            }
            const { roomCode, playerName } = parsed.data;
            const result = joinRoom(roomCode, {
                name: playerName,
                socketId: socket.id,
                token,
                isBot: false,
            });
            if (!result.ok) {
                return result;
            }
            emitState(result.seat.room);
            return { ok: true };
        });
    });

    socket.on('startGame', (ack) => handleSeatAction(ack, startGame));

    socket.on('move', (payload, ack) =>
        handleSeatAction(ack, (seat) => {
            const parsed = moveSchema.safeParse(payload);
            if (!parsed.success) {
                return { ok: false, error: 'Invalid move' };
            }
            return playMove(seat, parsed.data);
        }),
    );

    socket.on('startNextRound', (ack) => handleSeatAction(ack, nextRound));

    // return to room after the game
    socket.on('returnToRoom', (ack) => handleSeatAction(ack, returnToRoom));

    socket.on('leaveRoom', (ack) =>
        handleSeatAction(ack, (seat) => {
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

    socket.on('addBot', (ack) => handleSeatAction(ack, addBot));

    socket.on('removeBot', (botId, ack) =>
        handleSeatAction(ack, (seat) => {
            const parsed = playerIdSchema.safeParse(botId);
            if (!parsed.success) {
                return { ok: false, error: 'Invalid bot id' };
            }
            return removeBot(seat, parsed.data);
        }),
    );
});

console.log(`✅ server on port ${port} 🫡`);
