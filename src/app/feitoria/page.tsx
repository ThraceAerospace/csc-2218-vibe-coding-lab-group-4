"use client";

import Link from "next/link";
import { GameFrame } from "../game-ui";
import { useGame } from "../game-state";
import { PortMarket } from "../port-market";

export default function FeitoriaPage() {
  const { game } = useGame();
  const canTrade = game.leg === 2 && game.docked && game.outcome === "playing";
  return <GameFrame title="Goa Trading Post" subtitle="Goa · 1510" status={`Day ${game.turn} · ${game.gold} gold`} backHref="/" footer={<>
    <Link className="game-button game-button--gold" href="/">Return to voyage map</Link>
    <Link className="game-button game-button--dark" href="/cargo">Ship & crew</Link>
  </>}>
    <div className="illustrated-screen" style={{ backgroundImage: "linear-gradient(#0006,#0006),url('/feitoria.jpg')" }}>
      <section className="parchment-card parchment-card--trade">
        {game.leg !== 2 ? <><p className="card-kicker">Goa · not reached</p><h2>The market is still ahead</h2><p>Dock in Goa to buy and sell supplies at the local trading post.</p></> : <PortMarket portIndex={2} canTrade={canTrade} />}
      </section>
    </div>
  </GameFrame>;
}
