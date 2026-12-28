import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { SLOVAK_RULES } from '../../shared/games/mauMau/rules';
import type { RoomView } from '../../shared/socketEvents';
import { RoomScreen } from './RoomScreen';

const me = { id: 'me', name: 'Me', online: true, isBot: false };
const otherPlayer = { id: 'a', name: 'Player A', online: true, isBot: false };

const room: RoomView = {
    roomCode: 'ABC123',
    myId: 'me',
    ownerId: 'me',
    gameType: 'mauMau',
    rules: SLOVAK_RULES,
    players: [me, otherPlayer],
};

test('the owner can start the game', async () => {
    const user = userEvent.setup();
    const onStartGame = vi.fn().mockResolvedValue({ ok: true });
    render(
        <RoomScreen
            room={room}
            onStartGame={onStartGame}
            onAddBot={vi.fn()}
            onRemoveBot={vi.fn()}
            onSetGameType={vi.fn()}
            onSetRules={vi.fn()}
            onLeave={vi.fn()}
        />,
    );

    await user.click(screen.getByRole('button', { name: 'start game' }));

    expect(onStartGame).toHaveBeenCalledOnce();
});

test("the owner can't start the game alone", () => {
    render(
        <RoomScreen
            room={{ ...room, players: [me] }}
            onStartGame={vi.fn()}
            onAddBot={vi.fn()}
            onRemoveBot={vi.fn()}
            onSetGameType={vi.fn()}
            onSetRules={vi.fn()}
            onLeave={vi.fn()}
        />,
    );

    expect(screen.getByRole('button', { name: 'start game' })).toBeDisabled();
});

test('a guest waits for the owner', () => {
    render(
        <RoomScreen
            room={{ ...room, ownerId: 'a' }}
            onStartGame={vi.fn()}
            onAddBot={vi.fn()}
            onRemoveBot={vi.fn()}
            onSetGameType={vi.fn()}
            onSetRules={vi.fn()}
            onLeave={vi.fn()}
        />,
    );

    expect(screen.getByText('waiting for Player A to start the game')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'start game' })).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'game' })).toBeDisabled();
});
