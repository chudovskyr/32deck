// import { LocalGame } from './components/LocalGame';
import { StartScreen } from './components/StartScreen';
import { useOnlineGame } from './hooks/useOnlineGame.ts';

function App() {
    const { room, createRoom } = useOnlineGame();
    return (
        <>
            <header>
                <h1>32deck</h1>
            </header>
            <main>
                {!room && (
                    <StartScreen
                        onCreateRoom={createRoom}
                        onJoinRoom={() =>
                            Promise.resolve({ ok: false, error: 'Not connected yet' })
                        }
                    />
                )}
                {/* <LocalGame /> */}
            </main>
        </>
    );
}

export default App;
