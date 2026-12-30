import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import type { PlayerView } from '../../shared/games/mauMau/game';
import { SLOVAK_RULES } from '../../shared/games/mauMau/rules';
import { MauMauScreen } from './MauMauScreen';

const playerView: PlayerView = {
    rules: SLOVAK_RULES,
    myId: 'me',
    myName: 'Me',
    myHand: [
        { id: 'acorns-ober', suit: 'acorns', rank: 'ober' },
        { id: 'leaves-7', suit: 'leaves', rank: '7' },
    ],
    opponents: [{ id: 'a', name: 'Player A', cardCount: 4 }],
    playPileTop: [{ id: 'hearts-9', suit: 'hearts', rank: '9' }],
    drawPileLength: 20,
    currentSuit: 'hearts',
    currentPlayerId: 'me',
    winnerIds: [],
    pending: null,
    playableCardIds: ['acorns-ober'],
    canDraw: true,
    canSkip: false,
    phase: 'playing',
    loser: null,
    roundNumber: 1,
};

test('playing an ober asks for a suit', async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(
        <MauMauScreen
            playerView={playerView}
            onMove={onMove}
            onNextRound={vi.fn()}
            onPlayAgain={vi.fn()}
        />,
    );

    await user.click(screen.getByRole('button', { name: 'ober of acorns' }));
    await user.click(screen.getByRole('button', { name: 'pick bells' }));

    expect(onMove).toHaveBeenCalledExactlyOnceWith({
        playerId: 'me',
        type: 'play',
        playedCardIds: ['acorns-ober'],
        chosenSuit: 'bells',
    });
});

test("can't play unplayable card", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(
        <MauMauScreen
            playerView={playerView}
            onMove={onMove}
            onNextRound={vi.fn()}
            onPlayAgain={vi.fn()}
        />,
    );

    await user.click(screen.getByRole('button', { name: '7 of leaves' }));
    await user.click(screen.getByRole('button', { name: 'play cards' }));

    expect(onMove).not.toHaveBeenCalled();
});

test('plays two cards at once in order', async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(
        <MauMauScreen
            playerView={{
                ...playerView,
                myHand: [
                    { id: 'bells-9', suit: 'bells', rank: '9' },
                    { id: 'acorns-9', suit: 'acorns', rank: '9' },
                ],
                playableCardIds: ['bells-9', 'acorns-9'],
            }}
            onMove={onMove}
            onNextRound={vi.fn()}
            onPlayAgain={vi.fn()}
        />,
    );

    await user.click(screen.getByRole('button', { name: '9 of acorns' }));
    await user.click(screen.getByRole('button', { name: '9 of bells' }));
    await user.click(screen.getByRole('button', { name: 'play cards' }));

    expect(onMove).toHaveBeenCalledWith({
        chosenSuit: undefined,
        playedCardIds: ['acorns-9', 'bells-9'],
        playerId: 'me',
        type: 'play',
    });
});

test("shows no buttons on someone else's turn", () => {
    render(
        <MauMauScreen
            playerView={{
                ...playerView,
                currentPlayerId: 'a',
                playableCardIds: [],
                canDraw: false,
            }}
            onMove={vi.fn()}
            onNextRound={vi.fn()}
            onPlayAgain={vi.fn()}
        />,
    );

    expect(screen.queryByRole('button', { name: 'play cards' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'draw' })).not.toBeInTheDocument();
});
