import { createFileRoute } from "@tanstack/react-router";
import { PlayerCard } from "@western/player/player-card";
import { SAMPLE_PLAYER } from "@western/player/sample";

const PlayerPage = () => (
  <main className="mx-auto flex w-full max-w-sm flex-col gap-3 p-4">
    <h1 className="text-lg font-medium">Player</h1>
    <p className="text-muted-foreground text-sm">
      This is a sample. The browser extension shows your own player next to the
      game.
    </p>
    <PlayerCard player={SAMPLE_PLAYER} />
  </main>
);

export const Route = createFileRoute("/player")({
  component: PlayerPage,
  head: () => ({ meta: [{ title: "Player · Western" }] }),
});
