import { randomInt } from 'node:crypto';
import { Server, type Socket } from 'socket.io';
import {
    createGame,
    getGameLoser,
    getPlayerView,
    makeMove,
    MAX_PLAYERS,
    MIN_PLAYERS,
    removePlayer as removeGamePlayer,
    startNextRound,
    type GameState,
    type Move,
} from '../src/game.ts';
import type { Result } from '../src/result.ts';
import type { ClientToServerEvents, ServerToClientEvents } from '../src/socketEvents.ts';

interface Player {
    id: string;
    name: string;
    socketId: string | null; // null === offline, but can be rejoined
    token: string;
}

interface Room {
    ownerId: string;
    players: Player[];
    game: GameState | null;
    deleteTimer: NodeJS.Timeout | null; // starts when everyone goes offline
}

interface Seat {
    roomCode: string;
    room: Room;
    player: Player;
}

type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

const ABANDONED_ROOM_TTL_MS = 5 * 60 * 1000;

const port = Number(process.env.PORT ?? 3001);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(port, {
    cors: { origin: 'http://localhost:5173' },
});

const rooms = new Map<string, Room>();
const roomCodeByToken = new Map<string, string>();

function findSeatByToken(token: string): Seat | null {
    const roomCode = roomCodeByToken.get(token);
    if (!roomCode) {
        return null;
    }

    const room = rooms.get(roomCode);
    if (!room) {
        throw new Error('Room not found');
    }

    const player = room.players.find((player) => player.token === token);
    if (!player) {
        throw new Error('Player not found');
    }
    return { roomCode, room, player };
}

function findSocketSeat(token: string, socketId: string): Seat | null {
    const seat = findSeatByToken(token);
    return seat?.player.socketId === socketId ? seat : null;
}

function createRoomCode(length: number): string {
    const alphabet = 'abcdefghijklmnopqrstuvwxyz123456789';
    let code: string;
    do {
        code = Array.from({ length }, () => alphabet[randomInt(alphabet.length)]).join('');
    } while (rooms.has(code));
    return code;
}

function createRoom(owner: Omit<Player, 'id'>): Result<{ roomCode: string }> {
    if (roomCodeByToken.has(owner.token)) {
        return { ok: false, error: 'Already in a room' };
    }

    const roomCode = createRoomCode(6);
    const ownerId = crypto.randomUUID();
    rooms.set(roomCode, {
        ownerId,
        players: [{ id: ownerId, ...owner }],
        game: null,
        deleteTimer: null,
    });
    roomCodeByToken.set(owner.token, roomCode);
    return { ok: true, roomCode };
}

function joinRoom(roomCode: string, player: Omit<Player, 'id'>): Result {
    if (roomCodeByToken.has(player.token)) {
        return { ok: false, error: 'Already in a room' };
    }

    const room = rooms.get(roomCode);
    if (!room) {
        return { ok: false, error: 'Room not found' };
    }
    if (room.game) {
        return { ok: false, error: 'Game already started' };
    }
    if (room.players.length >= MAX_PLAYERS) {
        return { ok: false, error: 'Room is full' };
    }

    const playerId = crypto.randomUUID();
    room.players.push({ id: playerId, ...player });
    roomCodeByToken.set(player.token, roomCode);
    return { ok: true };
}

function emitRoomUpdate(roomCode: string) {
    const room = rooms.get(roomCode);
    if (!room) {
        throw new Error(`Room ${roomCode} not found`);
    }
    const players = room.players.map(({ id, name, socketId }) => ({
        id,
        name,
        online: socketId !== null,
    }));
    room.players.forEach((player) => {
        if (player.socketId === null) {
            return;
        }
        io.to(player.socketId).emit('roomUpdated', {
            roomCode,
            ownerId: room.ownerId,
            myId: player.id,
            players,
        });
    });
}

function emitGameUpdate(roomCode: string) {
    const room = rooms.get(roomCode);
    if (!room) {
        throw new Error(`Room ${roomCode} not found`);
    }
    const { game } = room;
    // if game is null, the players returned to room
    room.players.forEach((player) => {
        if (player.socketId === null) {
            return;
        }
        io.to(player.socketId).emit('gameUpdated', game ? getPlayerView(game, player.id) : null);
    });
}

function startGame(roomCode: string, senderId: string): Result {
    const room = rooms.get(roomCode);
    if (!room) {
        return { ok: false, error: 'Room not found' };
    }
    if (senderId !== room.ownerId) {
        return { ok: false, error: 'Only the owner can start the game' };
    }
    if (room.game) {
        return { ok: false, error: 'Game already started' };
    }

    const result = createGame(room.players.map(({ id, name }) => ({ id, name })));
    if (!result.ok) {
        return result;
    }
    room.game = result.game;
    return { ok: true };
}

function returnToRoom(roomCode: string): Result {
    const room = rooms.get(roomCode);
    if (!room) {
        return { ok: false, error: 'Room not found' };
    }
    if (!room.game) {
        return { ok: false, error: 'Game not started' };
    }
    if (!getGameLoser(room.game)) {
        return { ok: false, error: 'Game is not over' };
    }
    endGame(roomCode, room);
    return { ok: true };
}

function endGame(roomCode: string, room: Room) {
    room.game = null;
    room.players
        .filter((player) => player.socketId === null)
        .forEach((player) => leaveRoom(roomCode, player));
}

function removePlayer({ roomCode, room, player }: Seat) {
    if (room.game) {
        room.game = removeGamePlayer(room.game, player.id);
    }
    leaveRoom(roomCode, player);

    if (!rooms.has(roomCode) || !room.game) {
        return;
    }
    if (room.game.players.length < MIN_PLAYERS) {
        endGame(roomCode, room);
    } else {
        startDeleteTimerIfAbandoned(roomCode, room);
    }
}

function playMove(roomCode: string, senderId: string, move: Move): Result {
    const room = rooms.get(roomCode);
    if (!room) {
        return { ok: false, error: 'Room not found' };
    }
    if (!room.game) {
        return { ok: false, error: 'Game not started' };
    }
    if (move.playerId !== senderId) {
        return { ok: false, error: 'You can only move for yourself' };
    }

    const result = makeMove(room.game, move);
    if (!result.ok) {
        return result;
    }
    room.game = result.game;
    return { ok: true };
}

function nextRound(roomCode: string): Result {
    const room = rooms.get(roomCode);
    if (!room) {
        return { ok: false, error: 'Room not found' };
    }
    if (!room.game) {
        return { ok: false, error: 'Game not started' };
    }

    const result = startNextRound(room.game);
    if (!result.ok) {
        return result;
    }
    room.game = result.game;
    return { ok: true };
}

function leaveRoom(roomCode: string, player: Player) {
    const room = rooms.get(roomCode);
    if (!room) {
        throw new Error(`Room ${roomCode} not found`);
    }

    room.players = room.players.filter(({ id }) => id !== player.id);
    roomCodeByToken.delete(player.token);
    if (room.players.length === 0) {
        rooms.delete(roomCode);
        return;
    }
    if (room.ownerId === player.id) {
        room.ownerId = room.players[0].id;
    }
}

function deleteRoom(roomCode: string) {
    const room = rooms.get(roomCode);
    if (!room) {
        throw new Error(`Room ${roomCode} not found`);
    }

    room.players.forEach((player) => roomCodeByToken.delete(player.token));
    rooms.delete(roomCode);
}

function startDeleteTimerIfAbandoned(roomCode: string, room: Room) {
    if (room.players.some((player) => player.socketId !== null)) {
        return;
    }
    room.deleteTimer = setTimeout(() => {
        try {
            deleteRoom(roomCode);
        } catch (error) {
            console.error(error);
        }
    }, ABANDONED_ROOM_TTL_MS);
}

function clearDeleteTimer(room: Room) {
    if (room.deleteTimer) {
        clearTimeout(room.deleteTimer);
        room.deleteTimer = null;
    }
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

function checkForRejoin(token: string, socket: GameSocket) {
    const seat = findSeatByToken(token);
    if (!seat) {
        socket.emit('roomUpdated', null);
        socket.emit('gameUpdated', null);
        return;
    }

    const { roomCode, room, player } = seat;
    const oldSocketId = player.socketId;
    player.socketId = socket.id;
    clearDeleteTimer(room);

    if (oldSocketId) {
        // make old tab inactive
        io.to(oldSocketId).emit('connectionReplaced');
        io.to(oldSocketId).disconnectSockets();
    }

    // emit new room state to all
    emitRoomUpdate(roomCode);
    // if the rejoined player was in a game, emit them the current game state
    socket.emit('gameUpdated', room.game ? getPlayerView(room.game, player.id) : null);
}

io.on('connection', (socket) => {
    const { token: sentToken } = socket.handshake.auth;
    // this token is valid throughout the whole life of this connection
    const token = isValidToken(sentToken) ? sentToken : createToken();
    if (sentToken !== token) {
        socket.emit('session', token);
    }
    try {
        checkForRejoin(token, socket);
    } catch (error) {
        console.error(error);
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
            emitRoomUpdate(result.roomCode);
            return { ok: true };
        });
    });

    socket.on('joinRoom', ({ roomCode, playerName }, callback) => {
        handleSafely(callback, () => {
            const lowercaseCode = roomCode.toLowerCase();
            const result = joinRoom(lowercaseCode, {
                name: playerName,
                socketId: socket.id,
                token,
            });
            if (result.ok) {
                emitRoomUpdate(lowercaseCode);
            }
            return result;
        });
    });

    socket.on('startGame', (callback) => {
        handleSafely(callback, () => {
            const seat = findSocketSeat(token, socket.id);
            if (!seat) {
                return { ok: false, error: 'Not in a room' };
            }
            const { roomCode, player } = seat;
            const result = startGame(roomCode, player.id);
            if (result.ok) {
                emitGameUpdate(roomCode);
            }
            return result;
        });
    });

    socket.on('move', (move, callback) => {
        handleSafely(callback, () => {
            const seat = findSocketSeat(token, socket.id);
            if (!seat) {
                return { ok: false, error: 'Not in a room' };
            }
            const { roomCode, player } = seat;
            const result = playMove(roomCode, player.id, move);
            if (result.ok) {
                emitGameUpdate(roomCode);
            }
            return result;
        });
    });

    socket.on('startNextRound', (callback) => {
        handleSafely(callback, () => {
            const seat = findSocketSeat(token, socket.id);
            if (!seat) {
                return { ok: false, error: 'Not in a room' };
            }
            const { roomCode } = seat;
            const result = nextRound(roomCode);
            if (result.ok) {
                emitGameUpdate(roomCode);
            }
            return result;
        });
    });

    // return to room after the game
    socket.on('returnToRoom', (callback) => {
        handleSafely(callback, () => {
            const seat = findSocketSeat(token, socket.id);
            if (!seat) {
                return { ok: false, error: 'Not in a room' };
            }
            const { roomCode } = seat;
            const result = returnToRoom(roomCode);
            if (result.ok) {
                emitRoomUpdate(roomCode);
                emitGameUpdate(roomCode);
            }
            return result;
        });
    });

    socket.on('leaveRoom', (callback) => {
        handleSafely(callback, () => {
            const seat = findSocketSeat(token, socket.id);
            if (!seat) {
                return { ok: false, error: 'Not in a room' };
            }
            const { roomCode } = seat;
            removePlayer(seat);
            if (rooms.has(roomCode)) {
                emitRoomUpdate(roomCode);
                emitGameUpdate(roomCode);
            }
            socket.emit('roomUpdated', null);
            socket.emit('gameUpdated', null);
            return { ok: true };
        });
    });

    socket.on('disconnect', () => {
        try {
            const seat = findSocketSeat(token, socket.id);
            if (!seat) {
                return;
            }

            const { roomCode, room, player } = seat;
            if (room.game) {
                // they are in a game, make them offline
                player.socketId = null;
                startDeleteTimerIfAbandoned(roomCode, room);
            } else {
                // they are just in a room, game wasn't started
                leaveRoom(roomCode, player);
            }
            if (rooms.has(roomCode)) {
                emitRoomUpdate(roomCode);
            }
        } catch (error) {
            console.error(error);
        }
    });
});

console.log(`✅ server on port ${port} 🫡`);
