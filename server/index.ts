import { randomInt } from 'node:crypto';
import { Server, Socket, type DefaultEventsMap } from 'socket.io';
import {
    createGame,
    getGameLoser,
    getPlayerView,
    makeMove,
    MAX_PLAYERS,
    startNextRound,
    type GameState,
    type Move,
} from '../src/game.ts';
import type { Result } from '../src/result.ts';
import type { ClientToServerEvents, ServerToClientEvents } from '../src/socketEvents.ts';

interface SocketData {
    roomCode?: string;
    senderId?: string; // player/socket connection
}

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
}

type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents, DefaultEventsMap, SocketData>;

const port = Number(process.env.PORT ?? 3001);
const io = new Server<ClientToServerEvents, ServerToClientEvents, DefaultEventsMap, SocketData>(
    port,
    {
        cors: { origin: 'http://localhost:5173' },
    },
);

const rooms = new Map<string, Room>();

function findPlayerByToken(token: string) {
    for (const [roomCode, room] of rooms) {
        const player = room.players.find((player) => player.token === token);
        if (player) {
            return { roomCode, room, player };
        }
    }
    return null;
}

function createRoomCode(length: number): string {
    const alphabet = 'abcdefghijklmnopqrstuvwxyz123456789';
    let code: string;
    do {
        code = Array.from({ length }, () => alphabet[randomInt(alphabet.length)]).join('');
    } while (rooms.has(code));
    return code;
}

function createRoom(owner: Omit<Player, 'id'>) {
    const roomCode = createRoomCode(6);
    const ownerId = crypto.randomUUID();
    rooms.set(roomCode, {
        ownerId,
        players: [{ id: ownerId, ...owner }],
        game: null,
    });
    return { roomCode, ownerId };
}

function joinRoom(roomCode: string, player: Omit<Player, 'id'>): Result<{ playerId: string }> {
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
    return { ok: true, playerId };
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
    room.game = null;
    // make offline players leave
    room.players
        .filter((player) => player.socketId === null)
        .forEach((player) => leaveRoom(roomCode, player.id));
    return { ok: true };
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

function leaveRoom(roomCode: string, playerId: string) {
    const room = rooms.get(roomCode);
    if (!room) {
        throw new Error(`Room ${roomCode} not found`);
    }

    room.players = room.players.filter(({ id }) => id !== playerId);
    if (room.players.length === 0) {
        rooms.delete(roomCode);
        return;
    }
    if (room.ownerId === playerId) {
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
    const seat = findPlayerByToken(token);
    if (!seat) {
        socket.emit('roomUpdated', null);
        socket.emit('gameUpdated', null);
        return;
    }

    const { roomCode, room, player } = seat;
    const oldSocketId = player.socketId;
    player.socketId = socket.id;
    socket.data = { roomCode, senderId: player.id };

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
    // this token is valid through-out the whole life of this connection
    const token = isValidToken(sentToken) ? sentToken : createToken();
    if (sentToken !== token) {
        socket.emit('session', token);
    }
    checkForRejoin(token, socket);

    socket.on('echo', (text, callback) => {
        if (typeof callback === 'function') {
            callback(text);
        }
    });

    socket.on('createRoom', (ownerName, callback) => {
        handleSafely(callback, () => {
            if (findPlayerByToken(token)) {
                return { ok: false, error: 'Already in a room' };
            }
            const { roomCode, ownerId } = createRoom({
                name: ownerName,
                socketId: socket.id,
                token,
            });
            socket.data = { roomCode, senderId: ownerId };
            emitRoomUpdate(roomCode);
            return { ok: true };
        });
    });

    socket.on('joinRoom', ({ roomCode, playerName }, callback) => {
        handleSafely(callback, () => {
            if (findPlayerByToken(token)) {
                return { ok: false, error: 'Already in a room' };
            }
            const lowercaseCode = roomCode.toLowerCase();
            const result = joinRoom(lowercaseCode, {
                name: playerName,
                socketId: socket.id,
                token,
            });
            if (!result.ok) {
                return result;
            }
            socket.data = { roomCode: lowercaseCode, senderId: result.playerId };
            emitRoomUpdate(lowercaseCode);
            return { ok: true };
        });
    });

    socket.on('startGame', (callback) => {
        handleSafely(callback, () => {
            const { roomCode, senderId } = socket.data;
            if (!roomCode || !senderId) {
                return { ok: false, error: 'Not in a room' };
            }
            const result = startGame(roomCode, senderId);
            if (result.ok) {
                emitGameUpdate(roomCode);
            }
            return result;
        });
    });

    socket.on('move', (move, callback) => {
        handleSafely(callback, () => {
            const { roomCode, senderId } = socket.data;
            if (!roomCode || !senderId) {
                return { ok: false, error: 'Not in a room' };
            }
            const result = playMove(roomCode, senderId, move);
            if (result.ok) {
                emitGameUpdate(roomCode);
            }
            return result;
        });
    });

    socket.on('startNextRound', (callback) => {
        handleSafely(callback, () => {
            const { roomCode } = socket.data;
            if (!roomCode) {
                return { ok: false, error: 'Not in a room' };
            }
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
            const { roomCode } = socket.data;
            if (!roomCode) {
                return { ok: false, error: 'Not in a room' };
            }
            const result = returnToRoom(roomCode);
            if (result.ok) {
                emitRoomUpdate(roomCode);
                emitGameUpdate(roomCode);
            }
            return result;
        });
    });

    socket.on('disconnect', () => {
        try {
            const seat = findPlayerByToken(token);
            // player never joined or created a room
            if (!seat) {
                return;
            }
            // a newer socket from another tab rewrote the socketId
            if (seat.player.socketId !== socket.id) {
                return;
            }

            const { roomCode, room, player } = seat;
            if (room.game) {
                player.socketId = null; // make the player offline if they are in the game
            } else {
                leaveRoom(roomCode, player.id);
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
