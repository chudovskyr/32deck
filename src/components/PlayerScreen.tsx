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
    const { name, hand, opponents, id: myId, playPile, currentSuit, currentPlayerId } = playerView;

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

    const topCard = playPile.at(-1)!;

    return (
        <section>
            <header>
                <h2>{name}</h2>
                {currentPlayerId === myId && <span>Your turn</span>}
            </header>

            <ul>
                {opponents.map((opponent) => (
                    <li key={opponent.id}>
                        <Opponent opponent={opponent} />
                    </li>
                ))}
            </ul>

            <div>
                <Card onClick={drawCard} />
                <Card card={topCard} />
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
