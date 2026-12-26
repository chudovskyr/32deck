import { randomInt, randomUUID } from 'node:crypto';
import {
    applyBotMove,
    applyTimeoutMove,
    createGame,
    getCurrentPlayerId,
    getPhase,
    getPlayerView,
    makeMove,
    MAX_PLAYERS,
    MIN_PLAYERS,
    removePlayer,
    startNextRound,
    type GameState,
    type Move,
} from '../shared/games/mauMau/game.ts';
import type { Result } from '../shared/result.ts';
import { SLOVAK_RULES, type Rules } from '../shared/games/mauMau/rules.ts';
import { ROOM_CODE_LENGTH } from '../shared/constants.ts';
import type { OnlineState } from '../shared/socketEvents.ts';
import { logger } from './logger.ts';

const serverLog = logger.child({}, { msgPrefix: '[server] ' });

interface Player {
    id: string;
    name: string;
    socketId: string | null; // null === offline, but can be rejoined
    token: string; // for rejoining
    removeTimer: NodeJS.Timeout | null; // starts when player goes offline and removes them
    isBot: boolean;
}

type NewPlayer = Omit<Player, 'id' | 'removeTimer' | 'isBot'> & { isBot?: boolean };

export interface Room {
    code: string;
    ownerId: string;
    players: Player[];
    rules: Rules;
    game: GameState | null;
    turnTimer: {
        timeout: NodeJS.Timeout;
        game: GameState; // game the timer was started for
        endsAt: number;
        totalMs: number;
    } | null;
}

export interface Seat {
    room: Room;
    player: Player;
}

const OFFLINE_TIMEOUT_MS = 90 * 1000;
const TURN_TIMEOUT_MS = 25 * 1000;
const OFFLINE_TURN_TIMEOUT_MS = 6 * 1000;
const BOT_MOVE_DELAY_MS = 2 * 1000;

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
    return { room, player };
}

export function findSocketSeat(token: string, socketId: string): Seat | null {
    const seat = findSeatByToken(token);
    return seat?.player.socketId === socketId ? seat : null;
}

// the only way to enter a room
function addSeat(room: Room, newPlayer: NewPlayer): Seat {
    const player: Player = { id: randomUUID(), isBot: false, ...newPlayer, removeTimer: null };
    room.players.push(player);
    roomCodeByToken.set(player.token, room.code);
    return { room, player };
}

// the only way to leave a room
export function removeSeat({ room, player }: Seat) {
    clearRemoveTimer(player);
    room.players = room.players.filter(({ id }) => id !== player.id);
    roomCodeByToken.delete(player.token);

    const humans = room.players.filter((p) => !p.isBot);
    if (humans.length === 0) {
        // no game, so the next emitState stops the turn timer
        room.game = null;
        room.players.forEach(({ token }) => roomCodeByToken.delete(token));
        rooms.delete(room.code);
        serverLog.info({ roomCode: room.code }, 'room deleted');
        return;
    }
    if (room.ownerId === player.id) {
        room.ownerId = humans[0].id;
    }
    if (room.game) {
        room.game = removePlayer(room.game, player.id);
        if (room.players.length < MIN_PLAYERS) {
            endGame(room);
        }
    }
}

function endGame(room: Room) {
    room.game = null;
    room.players
        .filter((player) => player.socketId === null && !player.isBot)
        .forEach((player) => removeSeat({ room, player }));
}

function createRoomCode(): string {
    const alphabet = 'abcdefghijklmnopqrstuvwxyz123456789';
    const randomChar = () => alphabet[randomInt(alphabet.length)];
    let code: string;
    do {
        code = Array.from({ length: ROOM_CODE_LENGTH }, randomChar).join('');
    } while (rooms.has(code));
    return code;
}

export function createRoom(owner: NewPlayer): Result<{ seat: Seat }> {
    if (roomCodeByToken.has(owner.token)) {
        return { ok: false, error: 'Already in a room' };
    }

    const room: Room = {
        code: createRoomCode(),
        ownerId: '',
        players: [],
        rules: SLOVAK_RULES,
        game: null,
        turnTimer: null,
    };
    rooms.set(room.code, room);
    const seat = addSeat(room, owner);
    room.ownerId = seat.player.id;
    return { ok: true, seat };
}

export function joinRoom(roomCode: string, newPlayer: NewPlayer): Result<{ seat: Seat }> {
    if (roomCodeByToken.has(newPlayer.token)) {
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

    return { ok: true, seat: addSeat(room, newPlayer) };
}

export function addBot({ room, player }: Seat): Result {
    if (player.id !== room.ownerId) {
        return { ok: false, error: 'Only the owner can add bots' };
    }
    if (room.game) {
        return { ok: false, error: 'Game already started' };
    }
    if (room.players.length >= MAX_PLAYERS) {
        return { ok: false, error: 'Room is full' };
    }

    // first free number, so removing a bot can't lead to two bots with the same name
    let botNumber = 1;
    while (room.players.some(({ name }) => name === `bot #${botNumber}`)) {
        botNumber += 1;
    }
    // bots never connect, the token only keeps addSeat and removeSeat working
    addSeat(room, {
        name: `bot #${botNumber}`,
        socketId: null,
        token: randomUUID(),
        isBot: true,
    });
    return { ok: true };
}

export function removeBot({ room, player }: Seat, botId: string): Result {
    if (player.id !== room.ownerId) {
        return { ok: false, error: 'Only the owner can remove bots' };
    }
    if (room.game) {
        return { ok: false, error: 'Game already started' };
    }

    const bot = room.players.find(({ id, isBot }) => id === botId && isBot);
    if (!bot) {
        return { ok: false, error: 'Bot not found' };
    }
    removeSeat({ room, player: bot });
    return { ok: true };
}

export function setRules({ room, player }: Seat, rules: Rules): Result {
    if (player.id !== room.ownerId) {
        return { ok: false, error: 'Only the owner can change the rules' };
    }
    if (room.game) {
        return { ok: false, error: 'Game already started' };
    }

    room.rules = rules;
    return { ok: true };
}

export function getOnlineState(room: Room, player: Player): OnlineState {
    return {
        room: {
            roomCode: room.code,
            ownerId: room.ownerId,
            myId: player.id,
            rules: room.rules,
            players: room.players.map(({ id, name, socketId, isBot }) => ({
                id,
                name,
                online: isBot || socketId !== null,
                isBot,
            })),
        },
        game: room.game ? getPlayerView(room.game, player.id) : null,
        turnTimer: room.turnTimer
            ? { endsInMs: room.turnTimer.endsAt - Date.now(), totalMs: room.turnTimer.totalMs }
            : null,
    };
}

export function startGame({ room, player }: Seat): Result {
    if (player.id !== room.ownerId) {
        return { ok: false, error: 'Only the owner can start the game' };
    }
    if (room.game) {
        return { ok: false, error: 'Game already started' };
    }

    const result = createGame(
        room.players.map(({ id, name }) => ({ id, name })),
        room.rules,
    );
    if (!result.ok) {
        return result;
    }
    room.game = result.game;
    return { ok: true };
}

export function returnToRoom({ room }: Seat): Result {
    if (!room.game) {
        return { ok: false, error: 'Game not started' };
    }
    if (getPhase(room.game) !== 'gameOver') {
        return { ok: false, error: 'Game is not over' };
    }
    endGame(room);
    return { ok: true };
}

export function playMove({ room, player }: Seat, move: Move): Result {
    if (!room.game) {
        return { ok: false, error: 'Game not started' };
    }
    if (move.playerId !== player.id) {
        return { ok: false, error: 'You can only move for yourself' };
    }

    const result = makeMove(room.game, move);
    if (!result.ok) {
        return result;
    }
    room.game = result.game;
    return { ok: true };
}

export function nextRound({ room }: Seat): Result {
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

// the seat stays offline and rejoinable until the timer fires
export function setOffline(seat: Seat, onTimeout: () => void) {
    seat.player.socketId = null;
    seat.player.removeTimer = setTimeout(() => {
        try {
            const { room, player } = seat;
            serverLog.info({ roomCode: room.code, playerId: player.id }, 'removing offline player');
            removeSeat(seat);
            onTimeout();
        } catch (error) {
            serverLog.error(
                { err: error, roomCode: seat.room.code },
                'removing offline player failed',
            );
        }
    }, OFFLINE_TIMEOUT_MS);
}

// the seat gets the new socket, returns the old one so the caller can close it
export function rejoinSeat(
    token: string,
    newSocketId: string,
): { seat: Seat; oldSocketId: string | null } | null {
    const seat = findSeatByToken(token);
    if (!seat) {
        return null;
    }

    const oldSocketId = seat.player.socketId;
    seat.player.socketId = newSocketId;
    clearRemoveTimer(seat.player);
    return { seat, oldSocketId };
}

function clearRemoveTimer(player: Player) {
    if (player.removeTimer) {
        clearTimeout(player.removeTimer);
        player.removeTimer = null;
    }
}

// call after every change, starts a new timer when the turn changes
export function syncTurnTimer(room: Room, onTimeout: () => void) {
    const { game } = room;
    if (!game || getPhase(game) !== 'playing') {
        clearTurnTimer(room);
        return;
    }

    // same game object = same turn, e.g. someone only went offline or reconnected
    const isNewTurn = room.turnTimer?.game !== game;
    if (isNewTurn) {
        clearTurnTimer(room);
        startTurnTimer(room, game, onTimeout); // start timer for the new turn
    }
}

function startTurnTimer(room: Room, game: GameState, onTimeout: () => void) {
    const currentPlayerId = getCurrentPlayerId(game);
    const currentPlayer = room.players.find(({ id }) => id === currentPlayerId);
    if (!currentPlayer) {
        throw new Error(`Player ${currentPlayerId} is not in the room`);
    }

    const { isBot, socketId } = currentPlayer;
    const humanMs = socketId === null ? OFFLINE_TURN_TIMEOUT_MS : TURN_TIMEOUT_MS;
    const totalMs = isBot ? BOT_MOVE_DELAY_MS : humanMs;

    const timeout = setTimeout(() => {
        try {
            const result = isBot
                ? applyBotMove(game, currentPlayerId)
                : applyTimeoutMove(game, currentPlayerId);
            if (!result.ok) {
                throw new Error(result.error);
            }
            room.game = result.game;
            if (!isBot) {
                serverLog.info(
                    { roomCode: room.code, playerId: currentPlayerId },
                    'turn timed out',
                );
            }
            onTimeout();
        } catch (error) {
            serverLog.error({ err: error, roomCode: room.code }, 'turn timeout failed');
        }
    }, totalMs);

    room.turnTimer = { timeout, game, endsAt: Date.now() + totalMs, totalMs };
}

function clearTurnTimer(room: Room) {
    if (room.turnTimer) {
        clearTimeout(room.turnTimer.timeout);
        room.turnTimer = null;
    }
}
