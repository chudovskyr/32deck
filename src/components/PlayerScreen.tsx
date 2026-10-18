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
    const { name, hand, opponents, id, playPile } = playerView;

    function playCard(card: CardType) {
        const move: Move = {
            playerId: id,
            type: 'play',
            playedCardsIds: [card.id],
        };
        sendMove(move);
    }

    return (
        <>
            <p>name: {name}</p>
            {hand.map((card) => (
                <Card key={card.id} card={card} onClick={() => playCard(card)}></Card>
            ))}
            {opponents.map((o) => (
                <Opponent key={o.id}></Opponent>
            ))}
            <p>current top card</p>
            <Card card={playPile[0]}></Card>
        </>
    );
}
