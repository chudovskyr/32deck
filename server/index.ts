import { randomUUID } from 'node:crypto';
import type { Logger } from 'pino';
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
    setGameType,
    setOffline,
    setRules,
    startGame,
    syncTurnTimer,
    type Room,
    type Seat,
} from './rooms.ts';
import { GAME_SCHEMAS } from './gameSchemas.ts';
import {
    createRoomSchema,
    joinRoomSchema,
    removeBotSchema,
    setGameTypeSchema,
    tokenSchema,
} from './schemas.ts';
import { logger } from './logger.ts';

const port = Number(process.env.PORT ?? 3001);
const clientOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';
const io = new Server<ClientToServerEvents, ServerToClientEvents>(port, {
    cors: { origin: clientOrigin },
    maxHttpBufferSize: 10_000,
    pingInterval: 8_000,
    pingTimeout: 10_000,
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
    log: Logger,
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
        log.error({ err: error }, 'event handler failed');
        result = { ok: false, error: 'Server error' };
    }

    ack(result);
}

function createToken() {
    return randomUUID();
}

io.on('connection', (socket) => {
    const log = logger.child({ socketId: socket.id });
    // filter out the the ack callback
    socket.onAny((event, ...args) => {
        const data = args.filter((arg) => typeof arg !== 'function');
        log.debug({ event, payload: data.length > 1 ? data : data[0] }, 'event');
    });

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
        log.info({ rejoined: rejoined !== null }, 'connected');
    } catch (error) {
        log.error({ err: error }, 'rejoin failed');
    }

    // finds the player's seat, runs the action, sends the new state to the room if it worked
    function handleSeatAction(ack: (result: Result) => void, action: (seat: Seat) => Result) {
        handleSafely(log, ack, () => {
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

    socket.on('createRoom', (payload, ack) => {
        handleSafely(log, ack, () => {
            const parsed = createRoomSchema.safeParse(payload);
            if (!parsed.success) {
                return { ok: false, error: 'Invalid name' };
            }
            const result = createRoom({
                name: parsed.data.playerName,
                socketId: socket.id,
                token,
            });
            if (!result.ok) {
                return result;
            }
            emitState(result.seat.room);
            log.info({ roomCode: result.seat.room.code }, 'room created');
            return { ok: true };
        });
    });

    socket.on('joinRoom', (payload, ack) => {
        handleSafely(log, ack, () => {
            const parsed = joinRoomSchema.safeParse(payload);
            if (!parsed.success) {
                return { ok: false, error: 'Invalid room code or name' };
            }
            const { roomCode, playerName } = parsed.data;
            const result = joinRoom(roomCode, {
                name: playerName,
                socketId: socket.id,
                token,
            });
            if (!result.ok) {
                return result;
            }
            emitState(result.seat.room);
            log.info({ roomCode }, 'room joined');
            return { ok: true };
        });
    });

    socket.on('startGame', (ack) =>
        handleSeatAction(ack, (seat) => {
            const result = startGame(seat);
            if (result.ok) {
                const { room } = seat;
                log.info({ roomCode: room.code, playerCount: room.players.length }, 'game started');
            }
            return result;
        }),
    );

    socket.on('move', (payload, ack) =>
        handleSeatAction(ack, (seat) => {
            const { moveSchema } = GAME_SCHEMAS[seat.room.gameType];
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
            log.info({ roomCode: seat.room.code }, 'leaving room');
            removeSeat(seat);
            socket.emit('stateUpdated', null);
            return { ok: true };
        }),
    );

    socket.on('disconnect', (reason) => {
        log.info({ reason }, 'disconnected');
        try {
            const seat = findSocketSeat(token, socket.id);
            if (!seat) {
                return;
            }

            if (seat.room.gameState) {
                setOffline(seat, () => emitState(seat.room));
            } else {
                removeSeat(seat);
            }
            emitState(seat.room);
        } catch (error) {
            log.error({ err: error }, 'disconnect failed');
        }
    });

    socket.on('addBot', (ack) => handleSeatAction(ack, addBot));

    socket.on('removeBot', (payload, ack) =>
        handleSeatAction(ack, (seat) => {
            const parsed = removeBotSchema.safeParse(payload);
            if (!parsed.success) {
                return { ok: false, error: 'Invalid bot id' };
            }
            return removeBot(seat, parsed.data.botId);
        }),
    );

    socket.on('setGameType', (payload, ack) =>
        handleSeatAction(ack, (seat) => {
            const parsed = setGameTypeSchema.safeParse(payload);
            if (!parsed.success) {
                return { ok: false, error: 'Invalid game' };
            }
            return setGameType(seat, parsed.data.gameType);
        }),
    );

    socket.on('setRules', (payload, ack) =>
        handleSeatAction(ack, (seat) => {
            const { setRulesSchema } = GAME_SCHEMAS[seat.room.gameType];
            const parsed = setRulesSchema.safeParse(payload);
            if (!parsed.success) {
                return { ok: false, error: 'Invalid rules' };
            }
            return setRules(seat, parsed.data.rules);
        }),
    );
});

logger.info({ port }, 'server started 🫡');
