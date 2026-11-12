// import { LocalGame } from './components/LocalGame';
import { OnlineGame } from './components/OnlineGame';

function App() {
    return (
        <>
            <header>
                <h1>32deck</h1>
            </header>
            <main>
                <OnlineGame />
                {/* <LocalGame /> */}
            </main>
        </>
    );
}

export default App;
