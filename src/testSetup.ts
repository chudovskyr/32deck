import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

vi.stubGlobal('scrollTo', vi.fn());

beforeEach(() => {
    localStorage.clear();
    history.replaceState(null, '', '/');
});

afterEach(() => {
    cleanup();
});
