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
    removeTimer: NodeJS.Timeout | null; // runs while offline, removes the player when it fires
}

type NewPlayer = Omit<Player, 'id' | 'removeTimer'>;

interface Room {
    ownerId: string;
    players: Player[];
    game: GameState | null;
}

interface Seat {
    roomCode: string;
    room: Room;
    player: Player;
}

type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

const OFFLINE_TIMEOUT_MS = 60 * 1000;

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

function createRoom(owner: NewPlayer): Result<{ roomCode: string }> {
    if (roomCodeByToken.has(owner.token)) {
        return { ok: false, error: 'Already in a room' };
    }

    const roomCode = createRoomCode(6);
    const ownerId = crypto.randomUUID();
    rooms.set(roomCode, {
        ownerId,
        players: [{ id: ownerId, ...owner, removeTimer: null }],
        game: null,
    });
    roomCodeByToken.set(owner.token, roomCode);
    return { ok: true, roomCode };
}

function joinRoom(roomCode: string, player: NewPlayer): Result {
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
    room.players.push({ id: playerId, ...player, removeTimer: null });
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
    }
}

function setOffline({ player }: Seat) {
    player.socketId = null;
    player.removeTimer = setTimeout(() => {
        try {
            const seat = findSeatByToken(player.token);
            if (!seat) {
                return;
            }
            const { roomCode } = seat;
            removePlayer(seat);
            if (rooms.has(roomCode)) {
                emitRoomUpdate(roomCode);
                emitGameUpdate(roomCode);
            }
        } catch (error) {
            console.error(error);
        }
    }, OFFLINE_TIMEOUT_MS);
}

function clearRemoveTimer(player: Player) {
    if (player.removeTimer) {
        clearTimeout(player.removeTimer);
        player.removeTimer = null;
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

    clearRemoveTimer(player);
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
    clearRemoveTimer(player);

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

            const { roomCode, room } = seat;
            if (room.game) {
                setOffline(seat);
            } else {
                removePlayer(seat);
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
