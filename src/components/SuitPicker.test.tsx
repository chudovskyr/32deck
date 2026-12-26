import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { SuitPicker } from './SuitPicker';

test('picks the clicked suit', async () => {
    const user = userEvent.setup();
    const onPick = vi.fn();
    render(<SuitPicker onPick={onPick} onCancel={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'pick hearts' }));

    expect(onPick).toHaveBeenCalledExactlyOnceWith('hearts');
});
