import type { Card as CardType } from '../deck';
import type { Move, PlayerView } from '../engine';
import { Card } from './Card';
import { Opponent } from './Opponent';

export function PlayerScreen({
    playerView,
    sendMove,
}: {
    playerView: PlayerView;
    sendMove: (move: Move) => void;
}) {
    const {
        name,
        hand,
        opponents,
        id: myId,
        playPileTop,
        currentSuit,
        currentPlayerId,
    } = playerView;

    function playCard(card: CardType) {
        const move: Move = {
            playerId: myId,
            type: 'play',
            playedCardsIds: [card.id],
        };
        sendMove(move);
    }

    function drawCard() {
        const move: Move = {
            playerId: myId,
            type: 'draw',
        };
        sendMove(move);
    }

    return (
        <section>
            <header>
                <h2>{name}</h2>
                {currentPlayerId === myId && <span>Your turn</span>}
            </header>

            <ul>
                {opponents.map((opponent) => (
                    <li key={opponent.id}>
                        <Opponent opponent={opponent} isCurrent={opponent.id === currentPlayerId} />
                    </li>
                ))}
            </ul>

            <div>
                <Card onClick={drawCard} />
                <div>
                    {playPileTop.map((card) => (
                        <Card key={card.id} card={card} />
                    ))}
                </div>
                <p>Suit: {currentSuit}</p>
            </div>

            {/* my hand */}
            <ul>
                {hand.map((card) => (
                    <li key={card.id}>
                        <Card card={card} onClick={() => playCard(card)} />
                    </li>
                ))}
            </ul>
        </section>
    );
}
