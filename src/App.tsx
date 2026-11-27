import { lazy, Suspense } from 'react';
import { OnlineGame } from './components/OnlineGame';
import Drawings from './assets/drawings.svg?react';
import { Toaster } from './components/Toaster';

// dev-only screens
const Previews = lazy(() => import('./dev/Previews'));
const LocalGame = lazy(() => import('./dev/LocalGame'));

function getScreen() {
    const params = new URLSearchParams(location.search);
    const devMode = import.meta.env.DEV;

    if (devMode && params.has('preview')) {
        return <Previews />;
    }
    if (devMode && params.has('local')) {
        return <LocalGame />;
    }
    return <OnlineGame />;
}

export function App() {
    return (
        <>
            {/* all card drawings in one file, cards use them with <use href="#id" /> */}
            <Drawings width={0} height={0} style={{ position: 'absolute' }} aria-hidden="true" />
            <Toaster />
            <main>
                <Suspense fallback={<p>wait...</p>}>{getScreen()}</Suspense>
            </main>
        </>
    );
}
