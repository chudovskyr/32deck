import type { ReactNode } from 'react';
import { createDeck, SUITS, type Card, type Rank, type Suit } from '../../shared/deck';
import type { PlayerView } from '../../shared/games/mauMau/game';
import type { Result } from '../../shared/result';
import { SLOVAK_RULES } from '../../shared/games/mauMau/rules';
import type { RoomView, TurnTimer } from '../../shared/socketEvents';
import { Card as CardView } from '../components/Card';
import { MauMauScreen } from '../components/MauMauScreen';
import { RoomScreen } from '../components/RoomScreen';
import { StartScreen } from '../components/StartScreen';
import { toast } from 'sonner';

// dev-only page: every screen in fixed states, no server
// ?preview shows all of them, ?preview=<name> shows one

function makeCards(...ids: Card['id'][]): Card[] {
    return ids.map((id) => {
        const [suit, rank] = id.split('-') as [Suit, Rank];
        return { id, suit, rank };
    });
}

// my turn, top card 9 of hearts: the king, the ober and both 9s are playable
function makePlayerView(overrides: Partial<PlayerView> = {}): PlayerView {
    return {
        rules: SLOVAK_RULES,
        myId: 'me',
        myName: 'My Name',
        myHand: makeCards('leaves-7', 'bells-9', 'acorns-9', 'acorns-ober', 'hearts-king'),
        opponents: [
            { id: 'a', name: 'Player A', cardCount: 4 },
            { id: 'b', name: 'Player B', cardCount: 3 },
        ],
        drawPileLength: 15,
        playPileTop: makeCards('leaves-10', 'leaves-9', 'hearts-9'),
        currentSuit: 'hearts',
        currentPlayerId: 'me',
        winnerIds: [],
        pending: null,
        playableCardIds: ['hearts-king', 'acorns-ober', 'bells-9', 'acorns-9'],
        canDraw: true,
        canSkip: false,
        phase: 'playing',
        loser: null,
        roundNumber: 1,
        ...overrides,
    };
}

// I can't play or draw: it's someone else's turn, the round is over, or I can only skip
const NOTHING_TO_PLAY: Partial<PlayerView> = { playableCardIds: [], canDraw: false };

// the biggest hand: all 32 cards but the one on the pile and the other player's last one
const TOP_CARD_ID = 'hearts-9';
const LAST_CARD_ID = 'leaves-7';
const FULL_HAND = createDeck().filter(
    (card) => card.id !== TOP_CARD_ID && card.id !== LAST_CARD_ID,
);

const TURN_TIMER: TurnTimer = { endsInMs: 25_000, totalMs: 25_000 };

const ROOM_CODE = 'K7QD2M';
const ME = { id: 'me', name: 'My Name', online: true, isBot: false };
const PLAYER_A = { id: 'a', name: 'Player A', online: true, isBot: false };
const BOT_1 = { id: 'bot-1', name: 'bot #1', online: true, isBot: true };
const BOT_2 = { id: 'bot-2', name: 'bot #2', online: true, isBot: true };

const ok = async (): Promise<Result> => ({ ok: true });
const noop = () => {};
const showError = () => toast.error('some error message');

function room(overrides: Partial<RoomView> = {}) {
    const roomView: RoomView = {
        roomCode: ROOM_CODE,
        myId: 'me',
        ownerId: 'me',
        gameType: 'mauMau',
        rules: SLOVAK_RULES,
        players: [ME],
        ...overrides,
    };
    return (
        <RoomScreen
            room={roomView}
            onStartGame={ok}
            onAddBot={ok}
            onRemoveBot={ok}
            onSetGameType={ok}
            onSetRules={ok}
            onLeave={noop}
        />
    );
}

type GameOptions = Partial<PlayerView> & {
    offlinePlayerIds?: string[];
    botIds?: string[];
    turnTimer?: TurnTimer | null;
};

function game({
    offlinePlayerIds = [],
    botIds = [],
    turnTimer = TURN_TIMER,
    ...overrides
}: GameOptions = {}) {
    return (
        <MauMauScreen
            playerView={makePlayerView(overrides)}
            roomCode={ROOM_CODE}
            offlinePlayerIds={offlinePlayerIds}
            botIds={botIds}
            turnTimer={turnTimer}
            onMove={(move) => console.log('move', move)}
            onNextRound={noop}
            onPlayAgain={noop}
            onLeave={showError}
        />
    );
}

// every card of the deck, one row per suit, plus a card back
function allCards() {
    const deck = createDeck();
    return (
        <div style={{ display: 'grid', gap: 'var(--space-6)', padding: 'var(--space-4)' }}>
            {SUITS.map((suit) => (
                <div
                    key={suit}
                    style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)' }}
                >
                    {deck
                        .filter((card) => card.suit === suit)
                        .map((card) => (
                            <CardView key={card.id} card={card} />
                        ))}
                </div>
            ))}
            <div>
                <CardView />
            </div>
        </div>
    );
}

const STATES: Record<string, ReactNode> = {
    // the whole deck, to check every card drawing
    cards: allCards(),

    start: <StartScreen onCreateRoom={ok} onJoinRoom={ok} />,

    'room-waiting': room(),

    'room-ready': room({ players: [ME, PLAYER_A] }),

    // I'm the owner, so every bot has a remove button
    'room-bots': room({ players: [ME, PLAYER_A, BOT_1, BOT_2] }),

    'room-guest': room({ ownerId: 'a', players: [PLAYER_A, ME, BOT_1, BOT_2] }),

    'my-turn': game(),

    'pending-draws': game({
        playPileTop: makeCards('hearts-9', 'hearts-7'),
        pending: { type: 'draws', count: 3 },
        playableCardIds: ['leaves-7'],
    }),

    'pending-skips': game({
        myHand: makeCards('leaves-ace', 'hearts-king', 'acorns-ober'),
        playPileTop: makeCards('hearts-9', 'hearts-ace'),
        pending: { type: 'skips', count: 1 },
        playableCardIds: ['leaves-ace'],
        canDraw: false,
        canSkip: true,
    }),

    'pending-draws-opponent': game({
        ...NOTHING_TO_PLAY,
        playPileTop: makeCards('hearts-9', 'hearts-7'),
        pending: { type: 'draws', count: 3 },
        currentPlayerId: 'a',
    }),

    'pending-skips-opponent': game({
        ...NOTHING_TO_PLAY,
        playPileTop: makeCards('hearts-9', 'hearts-ace'),
        pending: { type: 'skips', count: 1 },
        currentPlayerId: 'a',
    }),

    // an ober was played and bells chosen: the suit differs from the top card
    'changed-suit': game({
        playPileTop: makeCards('hearts-9', 'acorns-ober'),
        currentSuit: 'bells',
        playableCardIds: ['acorns-ober', 'bells-9'],
    }),

    'opponent-turn': game({
        ...NOTHING_TO_PLAY,
        currentPlayerId: 'a',
    }),

    // joined mid-turn: the fill starts 60% full
    'opponent-turn-halfway': game({
        ...NOTHING_TO_PLAY,
        currentPlayerId: 'a',
        turnTimer: { endsInMs: 10_000, totalMs: 25_000 },
    }),

    // player counts: 2 to 5 (3 is my-turn above, 5 is crowded below)
    'two-players': game({
        opponents: [{ id: 'a', name: 'Player A', cardCount: 4 }],
    }),

    // B is on the move, D is offline, the first opponent is a bot
    'four-players': game({
        ...NOTHING_TO_PLAY,
        opponents: [
            { id: 'bot-1', name: 'bot #1', cardCount: 4 },
            { id: 'b', name: 'Player B', cardCount: 3 },
            { id: 'd', name: 'Player D', cardCount: 6 },
        ],
        currentPlayerId: 'b',
        offlinePlayerIds: ['d'],
        botIds: ['bot-1'],
    }),

    'round-over': game({
        ...NOTHING_TO_PLAY,
        myHand: [],
        opponents: [
            { id: 'a', name: 'Player A', cardCount: 0 },
            { id: 'b', name: 'Player B', cardCount: 2 },
        ],
        winnerIds: ['me', 'a'],
        phase: 'roundOver',
        loser: { id: 'b', name: 'Player B', isGameLoser: false },
    }),

    'game-over': game({
        ...NOTHING_TO_PLAY,
        myHand: makeCards('bells-king'),
        opponents: [
            { id: 'a', name: 'Player A', cardCount: 0 },
            { id: 'b', name: 'Player B', cardCount: 0 },
        ],
        winnerIds: ['b', 'a'],
        phase: 'gameOver',
        loser: { id: 'me', name: 'My Name', isGameLoser: true },
    }),

    // worst case: 5 players, long names, a big hand, and the one on turn is offline
    crowded: game({
        ...NOTHING_TO_PLAY,
        myHand: makeCards(
            'leaves-7',
            'leaves-8',
            'leaves-unter',
            'hearts-7',
            'hearts-10',
            'hearts-king',
            'bells-8',
            'bells-9',
            'bells-ace',
            'acorns-ober',
            'acorns-10',
            'acorns-ace',
        ),
        opponents: [
            { id: 'a', name: 'Very Long Player Name', cardCount: 5 },
            { id: 'c', name: 'Another Very Long Name', cardCount: 9 },
            { id: 'b', name: 'Player B', cardCount: 1 },
            { id: 'd', name: 'Player D', cardCount: 3 },
        ],
        currentPlayerId: 'c',
        offlinePlayerIds: ['c'],
        turnTimer: { endsInMs: 6_000, totalMs: 6_000 }, // the short offline turn
    }),

    // I hold 30 cards, playable: hearts, 9s, obers
    'my-full-hand': game({
        myHand: FULL_HAND,
        opponents: [{ id: 'a', name: 'Player A', cardCount: 1 }],
        drawPileLength: 0,
        playPileTop: makeCards(TOP_CARD_ID),
        playableCardIds: FULL_HAND.filter(
            (card) => card.suit === 'hearts' || card.rank === '9' || card.rank === 'ober',
        ).map((card) => card.id),
        canDraw: false,
    }),

    // a side seat holds 30 cards (the others are out of the round with 0)
    'side-full-hand': game({
        ...NOTHING_TO_PLAY,
        myHand: makeCards(LAST_CARD_ID),
        opponents: [
            { id: 'a', name: 'Very Long Player Name', cardCount: 30 },
            { id: 'b', name: 'Player B', cardCount: 0 },
            { id: 'c', name: 'Another Very Long Name', cardCount: 0 },
            { id: 'd', name: 'Player D', cardCount: 0 },
        ],
        drawPileLength: 0,
        playPileTop: makeCards(TOP_CARD_ID),
        canSkip: true,
    }),

    // 3 players, the left seat holds 29 cards, the right one and I hold 1 each
    'left-full-hand': game({
        ...NOTHING_TO_PLAY,
        myHand: makeCards(LAST_CARD_ID),
        opponents: [
            { id: 'a', name: 'Player A', cardCount: 29 },
            { id: 'b', name: 'Player B', cardCount: 1 },
        ],
        drawPileLength: 0,
        playPileTop: makeCards(TOP_CARD_ID),
        currentPlayerId: 'a',
    }),

    // the opponent holds 30 cards, I can only skip
    'opponent-full-hand': game({
        ...NOTHING_TO_PLAY,
        myHand: makeCards(LAST_CARD_ID),
        opponents: [{ id: 'a', name: 'Player A', cardCount: 30 }],
        drawPileLength: 0,
        playPileTop: makeCards(TOP_CARD_ID),
        canSkip: true,
    }),
};

const LINK_STYLE = { color: 'var(--color-accent)' };

export default function Previews() {
    const only = new URLSearchParams(location.search).get('preview');
    const names = only ? [only] : Object.keys(STATES);

    return (
        <>
            <nav>
                <a href="?preview" style={LINK_STYLE}>
                    all
                </a>
                {Object.keys(STATES).map((name) => (
                    <a key={name} href={`?preview=${name}`} style={LINK_STYLE}>
                        {' · '}
                        {name}
                    </a>
                ))}
            </nav>
            {names.map((name) => (
                <section key={name}>
                    <h2>{name}</h2>
                    {STATES[name]}
                </section>
            ))}
        </>
    );
}
