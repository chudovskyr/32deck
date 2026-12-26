import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import type { PlayerView } from '../../shared/game';
import { SLOVAK_RULES } from '../../shared/rules';
import { PlayerScreen } from './PlayerScreen';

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
    loser: null,
    roundNumber: 1,
};

test('playing an ober asks for a suit', async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(
        <PlayerScreen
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
        <PlayerScreen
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
