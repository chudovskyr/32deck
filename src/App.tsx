// import { LocalGame } from './components/LocalGame';
import { RoomScreen } from './components/RoomScreen';
import { StartScreen } from './components/StartScreen';
import { useOnlineGame } from './hooks/useOnlineGame.ts';

function App() {
    const { room, createRoom, joinRoom, startGame } = useOnlineGame();
    return (
        <>
            <header>
                <h1>32deck</h1>
            </header>
            <main>
                {!room && <StartScreen onCreateRoom={createRoom} onJoinRoom={joinRoom} />}
                {room && <RoomScreen room={room} onStartGame={startGame} />}
                {/* <LocalGame /> */}
            </main>
        </>
    );
}

export default App;
