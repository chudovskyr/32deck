import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { StartScreen } from './StartScreen';
import { Toaster } from './Toaster';

test('joins a room from an invite link', async () => {
    history.replaceState(null, '', '/?room=ABC123');
    const user = userEvent.setup();
    const onJoinRoom = vi.fn().mockResolvedValue({ ok: true });
    render(<StartScreen onJoinRoom={onJoinRoom} onCreateRoom={vi.fn()} />);

    await user.type(screen.getByLabelText('your name'), 'player');
    await user.click(screen.getByRole('button', { name: 'join room' }));

    expect(onJoinRoom).toHaveBeenCalledExactlyOnceWith({
        roomCode: 'ABC123',
        playerName: 'player',
    });
});

test('needs a name to create or join a room', () => {
    history.replaceState(null, '', '/?room=ABC123');
    render(<StartScreen onJoinRoom={vi.fn()} onCreateRoom={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'create room' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'join room' })).toBeDisabled();
});

test('shows the error when joining fails', async () => {
    history.replaceState(null, '', '/?room=ABC123');
    const user = userEvent.setup();
    const onJoinRoom = vi.fn().mockResolvedValue({ ok: false, error: 'Room is full' });
    render(
        <>
            <StartScreen onJoinRoom={onJoinRoom} onCreateRoom={vi.fn()} />
            <Toaster />
        </>,
    );

    await user.type(screen.getByLabelText('your name'), 'player');
    await user.click(screen.getByRole('button', { name: 'join room' }));

    expect(await screen.findByText('Room is full')).toBeInTheDocument();
});
